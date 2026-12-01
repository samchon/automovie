import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  IAutoMovieResolvedBones,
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
export function prepareHumanCarriedStraddleClear(
  bearer: IAutoMovieMotionHumanBody,
): (reading: IHumanCarriedCouplingFitRead) => boolean {
  const knees: readonly number[] = HUMAN_CARRIED_STRADDLE_KNEES.map(
    (knee: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[knee],
  );
  return (reading: IHumanCarriedCouplingFitRead): boolean => {
    const shapes: IAutoMovieResolvedBones = listResolvedBones([
      reading.theirs[AutoMovieEngineBoneIndex.hips]!,
      reading.theirs[AutoMovieEngineBoneIndex.leftUpperLeg]!,
      reading.theirs[AutoMovieEngineBoneIndex.rightUpperLeg]!,
    ]);
    const distance: ReturnType<typeof humanCollidersReading>["segment"] =
      humanCollidersReading(bearer, shapes).segment;
    return knees.every((knee: number): boolean => {
      const point: IAutoMovieVector3 = reading.fit.place(
        reading.mine[knee]!.worldPosition,
      );
      return (
        distance(point, point).distance >= -AutoMovieEngineFilmTolerance.SELF
      );
    });
  };
}
