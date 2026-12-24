import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { IMassRepeat } from "./IMassRepeat";

/**
 * Tell how a movement that repeats goes from one pass to the next, in level axes.
 *
 * The turn is about the upright line through the origin of the world.
 */
export function repeatMassPlace(
  { repeats, turn, set }: Pick<ILevelGroup, "repeats" | "turn" | "set">,
): IMassRepeat {
  const angle: number = Math3.radians(repeats?.turn ?? 0);
  const [c, s]: readonly [number, number] = [
    Math3.cos(angle),
    Math3.sin(angle),
  ];
  const { x, z }: Vector = set.enter({ x: 0, y: 0, z: 0 });
  const shift: Vector = turn.enter(repeats?.shift ?? { x: 0, y: 0, z: 0 });
  return {
    turn: [
      [c, s],
      [-s, c],
    ],
    shift: [x - c * x - s * z + shift.x, z + s * x - c * z + shift.z],
  };
}
