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
  // Determine which declaration pass would first find every parent ready.
  // A later parent delays the start by one pass. A ring never becomes ready.
  const starts = staging.bodies.map(({ start }) => start);
  const parents = starts.map((start) => start ? [...new Set(bodiesOfFrame(start.in))] : []);
  const remaining = parents.map((list) => list.length);
  const children: number[][] = starts.map(() => []);
  const ready: number[] = [];
  for (const [body, list] of parents.entries()) {
    if (!starts[body]) continue;
    if (list.length === 0) ready.push(body);
    for (const parent of list) children[parent]?.push(body);
  }
  const round = new Int32Array(starts.length);
  for (const parent of ready)
    for (const body of children[parent]!) {
      round[body] = Math.max(round[body]!, round[parent]! + (parent > body ? 1 : 0));
      remaining[body] = remaining[body]! - 1;
      if (remaining[body] === 0) ready.push(body);
    }
  const rounds: number[][] = [];
  for (const [body, start] of starts.entries())
    if (start && remaining[body] === 0)
      (rounds[round[body]!] ??= []).push(body);
  const compare = (a: number, b: number): number => round[a]! - round[b]! || a - b;
  for (const group of rounds) {
    for (const body of group) {
      const start = starts[body]!;
      const pose: IAutoMovieResolvedPose = {
        bodies: parents[body]!.sort(compare).map((parent) => placed.get(parent)!),
      };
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
