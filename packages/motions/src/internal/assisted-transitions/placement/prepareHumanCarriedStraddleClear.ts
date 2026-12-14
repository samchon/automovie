import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersReading } from "../../collider-distance/prepareHumanCollidersReading";
import { listResolvedBones } from "../../prop-interception/listResolvedBones";
import { HUMAN_CARRIED_STRADDLE_KNEES } from "../HUMAN_CARRIED_STRADDLE_KNEES";
import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";

/*
 * The exact collision check for the straddling key pose.
 */

/**
 * The measured knee clearance when the side envelope is inconclusive.
 */
export function prepareHumanCarriedStraddleClear(
  bearer: IAutoMovieMotionHumanBody,
): (reading: IHumanCarriedCouplingFitRead) => boolean {
  const knees: readonly number[] = HUMAN_CARRIED_STRADDLE_KNEES.map(
    (knee: AutoMovieHumanoidBone): number => AutoMovieCoreBoneIndex[knee],
  );
  const collide: ReturnType<typeof prepareHumanCollidersReading> =
    prepareHumanCollidersReading(bearer);
  return (reading: IHumanCarriedCouplingFitRead): boolean => {
    const shapes: IAutoMovieResolvedBones = listResolvedBones([
      reading.theirs[AutoMovieCoreBoneIndex.hips]!,
      reading.theirs[AutoMovieCoreBoneIndex.leftUpperLeg]!,
      reading.theirs[AutoMovieCoreBoneIndex.rightUpperLeg]!,
    ]);
    const distance: ReturnType<typeof collide>["segment"] =
      collide(shapes).segment;
    return knees.every((knee: number): boolean => {
      const point: IAutoMovieVector3 = reading.fit.place(
        reading.mine[knee]!.worldPosition,
      );
      return (
        distance(point, point).distance >= -AutoMovieCoreFilmTolerance.SELF
      );
    });
  };
}
