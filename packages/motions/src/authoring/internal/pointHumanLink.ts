import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCollidersCast } from "../../posture/internal/humanCollidersCast";

/*
 * A point along a link in the link's own frame
 * (`IAutoMovieMotionFrameTargetSegment`): the link's colliders ride it, so it
 * is taken once for a body.
 *
 * The link runs from its joint to its child's joint, the child the link's
 * longest at rest (the forearm of an upper arm, the middle finger's base of a
 * hand); a terminal link runs to its tip, where a ray along its own direction
 * from its parent meets its colliders' far end. On the axis the frame is the
 * link's own. On a face the origin is where a ray from outside along the
 * face's axis of the link's frame (front +Z, back −Z, left +X, right −X) first
 * meets the link's own colliders, +Y their outward normal there, +Z the link's
 * axis made square to it.
 * Parameter body: The body.
 * Parameter link: The link.
 * Returns: The reader of a share of the link's length and a face.
 */
export function preparePointHumanLink(
  body: IAutoMovieMotionHumanBody,
  link: AutoMovieHumanoidBone,
): (
  share: number,
  face: IAutoMovieMotionFrameTargetSegment["face"],
) => IAutoMovieRigidTransform {
  const index: number = AutoMovieEngineBoneIndex[link];
  const child: IAutoMovieBone | undefined = longest(
    body.topology.children[index] ?? [],
  );
  const own: IAutoMovieResolvedBone = {
    bone: link,
    localRotation: STILL,
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: STILL,
  };
  const only: (IAutoMovieResolvedBone | undefined)[] = [];
  only[index] = own;
  const end: IAutoMovieVector3 =
    child === undefined
      ? tip(body, link, only, body.bones[index]!.rest.translation)
      : child.rest.translation;
  return (
    share: number,
    face: IAutoMovieMotionFrameTargetSegment["face"],
  ): IAutoMovieRigidTransform => {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(end, share);
    if (face === undefined) return { position: point, rotation: STILL };
    const out: IAutoMovieVector3 =
      face === "front"
        ? { x: 0, y: 0, z: 1 }
        : face === "back"
          ? { x: 0, y: 0, z: -1 }
          : face === "left"
            ? { x: 1, y: 0, z: 0 }
            : { x: -1, y: 0, z: 0 };
    const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
      humanCollidersCast(
        body,
        only,
        AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.scale(out, OUTSIDE),
        ),
        AutoMovieEngineVector3.scale(out, -1),
        OUTSIDE,
      );
    if (hit === undefined)
      throw new Error(
        `The ${link}'s colliders have no ${face} face at ${share}`,
      );
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(hit.normal);
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        end,
        AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(end, y)),
      ),
    );
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
    const rotation: number[] = [0, 0, 0, 1];
    AutoMovieEngineSweepRotation.fromBasis(
      [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
      0,
      3,
      6,
      rotation,
      0,
    );
    return {
      position: hit.point,
      rotation: {
        x: rotation[0]!,
        y: rotation[1]!,
        z: rotation[2]!,
        w: rotation[3]!,
      },
    };
  };
}

/*
 * How far outside a link's colliders a ray starts to find their surface or
 * tip, metres: wider than any limb or trunk segment.
 */
const OUTSIDE: number = 1;

/*
 * The turn that leaves every direction where it is.
 */
const STILL: IAutoMovieResolvedBone["worldRotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};

/*
 * The child a link reaches farthest to at rest, the first of equal ones; none
 * for a terminal link.
 */
function longest(
  children: readonly IAutoMovieBone[],
): IAutoMovieBone | undefined {
  return children.reduce(
    (
      far: IAutoMovieBone | undefined,
      child: IAutoMovieBone,
    ): IAutoMovieBone | undefined =>
      far === undefined ||
      AutoMovieEngineVector3.length(child.rest.translation) >
        AutoMovieEngineVector3.length(far.rest.translation)
        ? child
        : far,
    undefined,
  );
}

/*
 * A terminal link's tip in its own frame: where a ray along the link's own
 * direction from its parent (its rest offset) meets the far end of its
 * colliders.
 */
function tip(
  body: IAutoMovieMotionHumanBody,
  link: AutoMovieHumanoidBone,
  only: IAutoMovieResolvedBones,
  rest: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(rest);
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
    humanCollidersCast(
      body,
      only,
      AutoMovieEngineVector3.scale(along, OUTSIDE),
      AutoMovieEngineVector3.scale(along, -1),
      OUTSIDE,
    );
  if (hit === undefined)
    throw new Error(`The ${link} has no colliders to end at`);
  return hit.point;
}
