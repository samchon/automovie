import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Add the marks of an axis to the rising stations of a wall, all in metres.
 *
 * A wall is drawn from probes between its marks. Without those of the axis, a bend that
 * passes every probe on the chord would be drawn straight. Marks outside the wall and those
 * at one of its own stations are left out.
 *
 * @param deviation Metres that the chords of the drawn wall may miss.
 */
export function mergeAxisMarks(
  axis: Pick<IAutoMovieViewAxis.IAxis, "marks">,
  stations: readonly number[],
  deviation: number,
): number[] {
  const first: number = stations[0]!;
  const last: number = stations.at(-1)!;
  const own: readonly number[] = axis.marks?.(1000 * first, 1000 * last, 1000 * deviation) ?? [];
  const near: number = weldDistance(Math.max(Math.abs(first), Math.abs(last)));
  const merged: number[] = [first];
  let k: number = 0;
  for (const next of stations.slice(1)) {
    for (; k < own.length && own[k]! / 1000 < next - near; ++k) {
      const station: number = own[k]! / 1000;
      if (station > merged.at(-1)! + near) merged.push(station);
    }
    merged.push(next);
  }
  return merged;
}
