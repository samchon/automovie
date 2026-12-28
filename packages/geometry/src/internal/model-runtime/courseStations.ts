import type { IAutoMovieTransform } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { distance } from "../vectors/vector3/distance";
import type { ICoursePath } from "./ICoursePath";

interface IStation {
  readonly steps: number;
  readonly frame: IAutoMovieTransform;
}

/** Share the turning frames between copies. Distances use the path's own length
 * along curves, and the chord between successive explicit places. */
export function courseStations(
  course: {
    readonly path: ICoursePath;
    readonly spacing: number;
    readonly frame: (way: number) => IAutoMovieTransform;
  } | {
    readonly places: readonly IAutoMovieTransform[];
    readonly closed: boolean;
    readonly linear: boolean;
  },
  metres: boolean,
): (copy: number) => readonly IStation[] {
  if ("places" in course) {
    const { places, closed } = course;
    const size: number = places.length;
    const ways: number[] = [0];
    if (metres)
      for (let i = 1; i < size + Number(closed); ++i)
        ways.push(ways[i - 1]! + distance(places[i - 1]!.translation, places[i % size]!.translation));
    return (copy) => {
      if (size < 2) throw new RangeError("Copies travel between two places at least");
      // On a straight uniform run the two stops determine every slide. Keep
      // the rest frame as well, since the follower is expressed in its axes.
      const compact = course.linear && !closed;
      const middle = copy > 0 && copy < size - 1;
      const count = compact ? middle ? 3 : 2 : closed ? size + 1 : size;
      return Array.from({ length: count }, (_, row) => {
        const j = compact && row !== 0 ? row === count - 1 ? size - 1 : copy : row;
        const index = closed ? (copy + j) % size : j;
        const wrap = closed && copy + j >= size;
        return {
          steps: metres
            ? ways[index]! - ways[copy]! + (wrap ? ways[size]! : 0)
            : closed ? j : j - copy,
          frame: places[index]!,
        };
      });
    };
  }
  const { path, spacing, frame } = course;
  const unit: number = metres ? 1 : spacing;
  const { length, closed } = path;
  const turning: ReadonlyMap<number, IAutoMovieTransform> = new Map(
    path.ways.map((way): [number, IAutoMovieTransform] => [way, frame(way)]),
  );
  // Two turning points nearer than this are one.
  const same: number = weldDistance(length);
  return (copy) => {
    const own: number = Math.min(length, copy * spacing);
    const rest: IAutoMovieTransform = turning.get(own) ?? frame(own);
    const rows: IStation[] = [{ steps: 0, frame: rest }];
    for (const [way, place] of turning) {
      // The end of a closed path is its start.
      if (closed && way === length) continue;
      const on: number = closed && way <= own + same ? way + length : way;
      if (Math.abs(on - own) > same && !(closed && on > own + length - same))
        rows.push({ steps: (on - own) / unit, frame: place });
    }
    if (closed) rows.push({ steps: length / unit, frame: rest });
    return rows.sort((a, b) => a.steps - b.steps);
  };
}
