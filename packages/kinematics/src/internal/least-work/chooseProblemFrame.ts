import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import type { ISpanProblem } from "./ISpanProblem";
import { coordinatesOnWay } from "./coordinatesOnWay";
import { linkFrame } from "./linkFrame";
import type { movementIndex } from "./movementIndex";
import { poseBody } from "./poseBody";
import { standingFrame } from "./standingFrame";
import { wayToLink } from "./wayToLink";

/**
 * Choose the frame in which a problem is written, or give `null` when it has no place.
 *
 * It is what the first statement holds onto at the begin of the span: the ground under a
 * foot, or the thing that a hand takes. Without a statement it is the root of the first body
 * whose root is read. Where the weight counts only its place and its turn about the weight
 * are taken out, so a slope stays a slope.
 */
export function chooseProblemFrame(
  { staging, pieces }: AutoMovieKinematicsWorkSharing.IProps,
  { span, statements, bodies, upright }: ISpanProblem,
  index: ReturnType<typeof movementIndex>,
): IAutoMovieRigidTransform | null {
  const { start } = span.interval;
  const moving: ReadonlySet<number> = new Set(
    bodies.flatMap(({ body, free, open }): number[] => (free || open.length > 0
      ? [body]
      : [])),
  );
  const found: IAutoMovieRigidTransform | null = place();
  if (found === null || !upright) return found;
  return {
    position: found.position,
    rotation: turnAbout(
      found.rotation,
      AutoMovieGeometryVector3.normalize(staging.staging.gravity),
    ),
  };

  function place(): IAutoMovieRigidTransform | null {
    for (const number of statements) {
      // Where a base states its root is in the curves, which are the same at every place.
      if (staging.statements[number]!.statement.type === "base") continue;
      const sides: readonly IAutoMovieResolvedFrame[] = staging.statements[number]!.frames.slice(
        0,
        2,
      );
      const held: IAutoMovieResolvedFrame | undefined = sides.find((
        frame,
      ): boolean => !moving.has(innermost(frame)?.body ?? -1)) ??
        sides[0];
      if (held === undefined) continue;
      const stands: IAutoMovieRigidTransform | null = standingFrame(
        staging,
        held,
      );
      if (stands !== null) return stands;
      const inner: IAutoMovieResolvedFrameFixed | null = innermost(held);
      return inner === null
        ? null
        : placeLink(inner.body, inner.link, inner.transform);
    }
    const rooted: ISpanProblem.IBody | undefined = bodies.find(
      ({ root }): boolean => root,
    );
    // What reads no root is the same wherever its body stands.
    if (rooted === undefined)
      return { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() };
    const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
      staging,
      pieces,
      rooted.body,
      start,
      "right",
      new Map(),
      coordinatesOnWay(staging, pieces, [
        { body: rooted.body, root: true, coordinates: new Int32Array() },
      ], undefined, index.holders),
      index.byBody,
    );
    return typeof pose === "string" ? null : pose.root;
  }

  function placeLink(
    body: number,
    link: number,
    local: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform | null {
    const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
      staging,
      pieces,
      body,
      start,
      "right",
      new Map(),
      coordinatesOnWay(staging, pieces, [wayToLink(staging, body, link)], undefined, index.holders),
      index.byBody,
    );
    if (typeof pose === "string") return null;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[body]!.rig,
      pose,
      want: { links: Int32Array.of(link) },
    });
    return swept.success
      ? AutoMovieGeometryRigidTransform.prepareCompose(linkFrame(swept.value.frames, link))(
          local,
        )
      : null;
  }
}

/** The first frame that a rule names which is fixed in a link or in the world. */
function innermost(
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrameFixed | null {
  if (frame.type === "loose") return null;
  return frame.type === "fixed"
    ? frame
    : frame.of[0] === undefined
      ? null
      : innermost(frame.of[0]);
}

/**
 * The part of a turn that goes about one direction of space. What is left of it tilts that
 * direction, so a further turn about it changes this part alone. A half turn that lays the
 * direction upside down has no such part.
 */
function turnAbout(
  { x, y, z, w }: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const along: number = AutoMovieGeometryVector3.dot({ x, y, z }, axis);
  const size: number = AutoMovieGeometryMath.hypot(along, w);
  if (size === 0) return AutoMovieGeometryQuaternion.identity();
  return { ...AutoMovieGeometryVector3.scale(axis, along / size), w: w / size };
}
