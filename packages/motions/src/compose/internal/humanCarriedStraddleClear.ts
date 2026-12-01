import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";
import { HUMAN_CARRIED_STRADDLE_KNEES } from "./HUMAN_CARRIED_STRADDLE_KNEES";
import { humanCollidersReading } from "../../posture/internal/HumanColliders";

/*
 * The exact collision check for the straddling key pose.
 */

/*
 * The measured knee clearance when the side envelope is inconclusive.
 */
export function humanCarriedStraddleClear(
  bearer: IAutoMovieMotionHumanBody,
  reading: IHumanCarriedCouplingFitRead,
): boolean {
  const shapes: (IAutoMovieResolvedBone | undefined)[] = new Map([
    ["hips", reading.theirs[AutoMovieEngineBoneIndex.hips]!],
    ["leftUpperLeg", reading.theirs[AutoMovieEngineBoneIndex.leftUpperLeg]!],
    ["rightUpperLeg", reading.theirs[AutoMovieEngineBoneIndex.rightUpperLeg]!],
  ]);
  const distance: ReturnType<typeof humanCollidersReading>["segment"] =
    humanCollidersReading(bearer, shapes).segment;
  return HUMAN_CARRIED_STRADDLE_KNEES.every(
    (knee: AutoMovieHumanoidBone): boolean => {
      const point: IAutoMovieVector3 = reading.fit.place(
        reading.mine[AutoMovieEngineBoneIndex[knee]]!.worldPosition,
      );
      return (
        distance(point, point).distance >= -AutoMovieEngineFilmTolerance.SELF
      );
    },
  );
}
