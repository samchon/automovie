import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { coordinateFreedomOf } from "./coordinateFreedomOf";
import { cutBodies } from "./cutBodies";
import { measureEffort } from "./measureEffort";
import { nameCoordinate } from "./nameCoordinate";
import { sampleSeen } from "./sampleSeen";
import { sourceOpen } from "./sourceOpen";
import { tieStretches } from "./tieStretches";

/**
 * The share of its strength that a coordinate needs, of a turn that several share the
 * greatest one. A tie that binds for a while bears and passes on only while it does.
 *
 * Nothing bounds a load between two readings, so the answer over a time is one by samples.
 */
export function sourceEffort(
  context: IMeasureContext,
  { body, coordinates }: IAutoMovieResolvedCoordinateUse,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const { id, rig } = context.staging.bodies[body]!;
  const asked: readonly number[] = [...coordinates];
  const weak: number | undefined = asked.find(
    (coordinate) => !coordinateFreedomOf(rig, coordinate)?.strength,
  );
  if (weak !== undefined)
    return sourceOpen("share", `strength of ${nameCoordinate(rig, weak)} of ${id}`);
  const stretches = tieStretches(context, body);
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => measureEffort(
    context,
    body,
    stretches.find((one) => holdsAt(one.interval, second, side))?.rig ?? rig,
    asked,
    second,
    side,
  );
  return {
    unit: "share",
    cuts: [
      ...cutBodies(context.motion, [body], interval),
      ...stretches.slice(1).map((one) => one.interval.start),
    ],
    ...sampleSeen(read),
  };
}
