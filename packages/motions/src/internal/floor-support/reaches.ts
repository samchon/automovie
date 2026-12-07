import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointReach } from "./IJointReach";
import type { ILink } from "./ILink";
import { READ } from "./READ";

/**
 * Read a body's joint reaches from its profile at rest: for each joint that
 * carries some but not all of the read colliders, the longest chain length from
 * it to a read collider's farthest bound, metres.
 */
export function reaches(
  body: Pick<IAutoMovieMotionHumanBody, "profile">,
): IJointReach[] {
  const { segments, joints }: IAutoMovieMotionHumanBody["profile"] =
    body.profile;
  // Each joint's child segment, whether its collider is read, and the joints
  // its child carries: the profile's names resolved once.
  const links: ILink[] = joints.map(
    (joint): ILink => ({
      joint,
      segment: segments.find(
        (segment): boolean => segment.bone === joint.child,
      )!,
      read: READ.includes(joint.child),
      below: [],
    }),
  );
  for (const link of links)
    link.below.push(
      ...links.filter(
        (other: ILink): boolean => other.joint.parent === link.joint.child,
      ),
    );
  function anchor({ joint, segment }: ILink): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      segment.neutral.position,
      AutoMovieEngineQuaternion.rotateVector(
        segment.neutral.rotation,
        joint.childFrame.position,
      ),
    );
  }
  // A segment's own reach: the farthest corner of its colliders' bounds
  // from its joint.
  function extent(link: ILink): number {
    const from: IAutoMovieVector3 = anchor(link);
    let out: number = 0;
    for (const shape of link.segment.shapes) {
      const box = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
        link.segment.neutral,
      );
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z])
            out = Math.max(
              out,
              AutoMovieEngineVector3.distance(from, { x, y, z }),
            );
    }
    return out;
  }
  // The reach of the joint into a segment: its read collider's extent and,
  // through each child joint, the length to it plus that joint's reach.
  function reach(link: ILink): number {
    let out: number = link.read ? extent(link) : 0;
    for (const child of link.below) {
      const below: number = reach(child);
      if (below > 0)
        out = Math.max(
          out,
          AutoMovieEngineVector3.distance(anchor(link), anchor(child)) + below,
        );
    }
    return out;
  }
  function carried(link: ILink): number {
    return link.below.reduce(
      (count: number, child: ILink): number => count + carried(child),
      link.read ? 1 : 0,
    );
  }
  const out: IJointReach[] = [];
  for (const link of links) {
    const count: number = carried(link);
    if (count === 0 || count === READ.length) continue;
    out.push({ bone: link.joint.child, reach: reach(link) });
  }
  return out;
}
