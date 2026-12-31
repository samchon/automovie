import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

type IBoxes = AutoMoviePhysicsLooseGrouping.IBoxes;

/**
 * Give boxes around what two lists of them say, over the time of the first.
 *
 * Where the second tells nothing, the first counts alone.
 */
export function joinBoxes(one: IBoxes, other: IBoxes | undefined): IBoxes {
  if (other === undefined) return one;
  const begin: number = one.times[0]!;
  const finish: number = one.times.at(-1)!;
  const times: Float64Array = Float64Array.from(
    new Set([...one.times, ...other.times.filter((second) => begin < second && second < finish)]),
  ).sort();
  const boxes: Float64Array = new Float64Array(6 * (times.length - 1));
  let own: number = 0;
  let beside: number = 0;
  for (let stretch: number = 0; stretch < times.length - 1; ++stretch) {
    const [start, end]: readonly [number, number] = [times[stretch]!, times[stretch + 1]!];
    while (one.times[own + 1]! <= start) ++own;
    while (beside < other.times.length - 1 && other.times[beside + 1]! <= start) ++beside;
    const isTold: boolean = beside < other.times.length - 1 && other.times[beside]! <= start && end <= other.times[beside + 1]!;
    for (let side: number = 0; side < 6; ++side) {
      const value: number = one.boxes[6 * own + side]!;
      const known: number = isTold ? other.boxes[6 * beside + side]! : value;
      boxes[6 * stretch + side] = side < 3 ? Math.min(value, known) : Math.max(value, known);
    }
  }
  return { times, boxes };
}
