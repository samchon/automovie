import type { ITimingProfile } from "./ITimingProfile";

/** A profile without the cells that have no length. */
export function straightProfile(
  places: readonly number[],
  squares: readonly number[],
  reached: ITimingProfile["reached"],
): ITimingProfile {
  const last: number = places.length - 1;
  const kept: number[] = [0];
  const width: number = (places[last] - places[0]) * SHORTEST_CELL;
  for (let at: number = 1; at < last; ++at)
    if (
      places[at] - places[kept[kept.length -
      1]] > width &&
      places[last] - places[at] > width
    )
      kept.push(at);
  kept.push(last);
  return {
    places: kept.map((at: number): number => places[at]),
    squares: kept.map((at: number): number => squares[at]),
    // A cell keeps the limit of the first part that has a length in it.
    reached: kept.slice(1).map((at: number, cell: number) => {
      for (let part: number = kept[cell]; part < at; ++part)
        if (places[part + 1] - places[part] > width) return reached[part];
      return null;
    }),
  };
}

/** Shortest cell that is kept, a share of the way. */
const SHORTEST_CELL = 1e-12;
