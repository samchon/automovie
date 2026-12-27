import {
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

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { startParted } from "../piece-joining/startParted";
import type { IMoving } from "./IMoving";
import { WORLD } from "./WORLD";
import { placeFramesIn } from "./placeFramesIn";
import { speedOfPoint } from "./speedOfPoint";

/**
 * Put every body where it begins, one that others stand on before them, with the links that are off already.
 *
 * A body without a start, and one whose start names such a body, is not in the answer:
 * the statement that places it is computed later.
 */
export function placeStarts(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf">;
  readonly staging: IAutoMovieResolvedStaging;
}): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const { passes, staging } = props;
  if (passes.startsOf !== undefined) return passes.startsOf(staging);
  const warnings: IPasses.IFinding[] = [];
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
      const atStart = (one: IPasses.IFinding): IPasses.IFinding => ({
        ...one,
        segments: ["bodies", body, "start", "in", ...one.segments],
      });
      if (found.warnings) warnings.push(...found.warnings.map(atStart));
      if (!found.success)
        return {
          ...found,
          ...(warnings.length ? { warnings } : {}),
          errors: found.errors.map(atStart),
        };
      placed.set(body, startIn(body, start, found.value[0]!));
      more = true;
    }
  }
  return {
    success: true,
    ...(warnings.length ? { warnings } : {}),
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
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    frame.at.rotation,
    start.place.position,
  );
  // What is not stated moves with the frame in which the body is placed.
  const carrier: IMoving["velocity"] = frame.velocity ?? WORLD.velocity;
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
      linear: start.velocity?.linear ?? speedOfPoint(carrier, arm),
      angular: start.velocity?.angular ?? carrier.angular,
    },
    rates: start.rates,
    ...(parted.length === 0 ? {} : { parted }),
  };
}
