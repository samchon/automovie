import { AutoMovieCoreMotionCycle } from "@automovie/core";
import type { IAutoMovieMotionTravelStride } from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import type { IMovementTravel } from "./IMovementTravel";
import type { IMovementRig } from "./prepareMovementRig";

/**
 * Step legs in a wave from the hind pair to the front.
 *
 * `AutoMovieCoreMotionCycle.metachronal` lays the footfalls of Wilson's
 * metachronal gait (1966, Annu Rev Entomol 11:103).
 *
 * @param travel The leg wave.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @returns The `stride` cycle, or the finding of its pairs, duty or lag.
 */
export function prepareStrideTravel(
  travel: IAutoMovieMotionTravelStride,
  path: string,
  rig: IMovementRig,
): MovementResult<IMovementTravel> {
  const { start, end, frequency, offset, pairs, duty, lag, opposition }: IAutoMovieMotionTravelStride =
    travel;
  const footfalls: ReturnType<typeof AutoMovieCoreMotionCycle.metachronal> =
    locateMovementFindings(
      AutoMovieCoreMotionCycle.metachronal({
        pairs,
        duty,
        lag,
        ...(opposition === undefined ? {} : { opposition }),
      }),
      path,
      rig.location,
    );
  if (!footfalls.success) return footfalls;
  const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
    locateMovementFindings(
      AutoMovieCoreMotionCycle.prepareFromTime({
        name: "stride",
        start,
        ...(end === undefined ? {} : { end }),
        frequency,
        ...(offset === undefined ? {} : { offset }),
        footfalls: footfalls.value,
      }),
      path,
      rig.location,
    );
  if (!cycle.success) return cycle;
  return {
    success: true,
    value: {
      span: { start, end: end ?? Infinity },
      cycles: [cycle.value],
    },
  };
}
