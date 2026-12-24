import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelNumbers } from "./ILevelNumbers";

/**
 * Write the numbers of a vector in world axes, six for each of x, y and z.
 *
 * @param set Turns places, for a vector that is one.
 */
export function leaveLevelNumbers(
  { x, y, z }: ILevelNumbers,
  turn: ILevelFrame,
  set: ILevelFrame = turn,
): Float64Array {
  const numbers: Float64Array = new Float64Array(18);
  for (let order: number = 0; order < 6; ++order) {
    const world = (order === 0 ? set : turn).leave({
      x: x[order]!,
      y: y[order]!,
      z: z[order]!,
    });
    numbers[order] = world.x;
    numbers[6 + order] = world.y;
    numbers[12 + order] = world.z;
  }
  return numbers;
}
