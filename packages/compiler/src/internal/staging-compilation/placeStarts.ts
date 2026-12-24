import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedParted,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { placeFramesIn } from "./placeFramesIn";
import { startParted } from "./startParted";

/**
 * Put every body where it begins, one that others stand on before them, with the links that are off already.
 *
 * A body without a start, and one whose start names such a body, is not in the answer:
 * the statement that places it is computed later.
 */
export function placeStarts(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
}): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const { passes, staging } = props;
  const placed: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  for (let more: boolean = true; more; ) {
    more = false;
    for (const [body, { start }] of staging.bodies.entries()) {
      if (
        start === null ||
        placed.has(body) ||
        bodiesOfFrame(start.in).some((
        other,
      ) => !placed.has(other))
      )
        continue;
      const pose: IAutoMovieResolvedPose = { bodies: [...placed.values()] };
      const found: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn({
        passes,
        staging,
        pose,
        // No correction has moved anything where it begins.
        bases: pose,
        frames: [start.in],
        relations: [],
      });
      if (!found.success)
        return {
          ...found,
          errors: found.errors.map((error) => ({ ...error, segments: ["bodies", body, "start", "in", ...error.segments] })),
        };
      placed.set(body, startIn(body, start, found.value[0]!));
      more = true;
    }
  }
  return {
    success: true,
    value: {
      bodies: staging.bodies.flatMap((_, body) => placed.get(body) ?? []),
    },
  };
}

function startIn(
  body: number,
  start: IAutoMovieResolvedBody.IStart,
  frame: AutoMovieKinematicsFrameReading.IPlaced,
): IAutoMovieResolvedPose.IBody {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    frame.at.rotation,
    start.place.position,
  );
  const turning: IAutoMovieVector3 = frame.velocity?.angular ?? zero;
  // What is not stated moves with the frame in which the body is placed.
  const carried: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    frame.velocity?.linear ?? zero,
    AutoMovieGeometryVector3.cross(turning, arm),
    AutoMovieGeometryMath.radians(1),
  );
  const parted: readonly IAutoMovieResolvedParted[] = startParted(start);
  return {
    body,
    root: {
      position: AutoMovieGeometryVector3.add(frame.at.position, arm),
      rotation: AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          frame.at.rotation,
          start.place.rotation,
        ),
      ),
    },
    values: start.values,
    velocity: {
      linear: start.velocity?.linear ?? carried,
      angular: start.velocity?.angular ?? turning,
    },
    rates: start.rates,
    ...(parted.length === 0 ? {} : { parted }),
  };
}
