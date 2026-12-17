import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import { CAR_RECIPE_STEER_STEP } from "./CAR_RECIPE_STEER_STEP";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { ackermannCarRecipe } from "./ackermannCarRecipe";

/** Sample the signed steering range with an exact straight-ahead row. */
export function carSteeringRows(
  d: ICarBodyLayout["d"],
  offset: number,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const ratio: number = d.steeringRatio!;
  const lock: number = d.lockTurns! * 180;
  const rows: number = Math.ceil(lock / ratio / CAR_RECIPE_STEER_STEP);
  return Array.from(
    { length: 2 * rows + 1 },
    (_: unknown, k: number): IAutoMovieAffordanceCoupling.IPoint => {
      const steering: number =
        k === 0 ? -lock : k === 2 * rows ? lock : (lock * (k - rows)) / rows;
      return {
        leader: steering,
        follower: ackermannCarRecipe(steering / ratio, d.wheelbase!, offset),
      };
    },
  );
}
