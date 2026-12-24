import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelWish } from "./ILevelWish";

const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

/** Rounding of the parts of a unit vector that was turned. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Tell a wish in level axes.
 *
 * @param turn Turns vectors.
 * @param set Turns places.
 * @returns Nothing for a wish with a free direction where the world axes are not level
 *   or upright, because the height is found before the level places.
 */
export function enterMassWish(
  { centre, second, rank, weight }: AutoMovieKinematicsMassMovement.IWish,
  turn: ILevelFrame,
  set: ILevelFrame,
): ILevelWish | undefined {
  const place: Record<"x" | "y" | "z", number | null> = { x: null, y: null, z: null };
  const whole: Vector = set.enter({ x: centre[0] ?? 0, y: centre[1] ?? 0, z: centre[2] ?? 0 });
  if (centre.every((one) => one !== null)) return { second, rank, weight, place: whole };
  for (const [index, axis] of AXES.entries()) {
    if (centre[index] === null) continue;
    const way: Vector = turn.enter(axis);
    const own = (["x", "y", "z"] as const).find((one) => 1 - Math.abs(way[one]) <= ROUNDING);
    if (!own) return undefined;
    place[own] = whole[own];
  }
  return { second, rank, weight, place };
}
