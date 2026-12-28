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
    readonly count: number;
    readonly closed: boolean;
    readonly copyFrame: (index: number) => IAutoMovieTransform;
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
  const { path, spacing, frame, closed, count, copyFrame } = course;
  const unit = metres ? 1 : spacing;
  // Travel can close an open path. Its last copy returns straight to the
  // first, in one step or by the chord in metres. The unoccupied tail of
  // the open path is then outside the trip.
  const returns = closed && !path.closed;
  const end = returns ? Math.min(path.length, (count - 1) * spacing) : path.length;
  const length = returns ? end + (metres
    ? distance(copyFrame(0).translation, copyFrame(count - 1).translation)
    : spacing) : end;
  const same = weldDistance(length);
  const turning = new Map<number, IAutoMovieTransform>();
  for (const way of path.ways) {
    if (way > end || (path.closed && way === end)) break;
    const index = Math.round(way / spacing);
    turning.set(way, index < count && index * spacing === way ? copyFrame(index) : frame(way));
  }
  if (returns && !turning.has(end)) turning.set(end, copyFrame(count - 1));
  return (copy) => {
    const own = Math.min(end, copy * spacing);
    const rest = turning.get(own) ?? copyFrame(copy);
    const rows: IStation[] = [];
    const start = { steps: 0, frame: rest };
    if (closed) rows.push(start);
    let inserted = closed;
    for (const [way, place] of turning) {
      if (closed && way <= own + same) continue;
      if (!inserted && way > own) {
        rows.push(start);
        inserted = true;
      }
      if (Math.abs(way - own) > same && (!closed || way <= own + length - same))
        rows.push({ steps: (way - own) / unit, frame: place });
    }
    if (!inserted) rows.push(start);
    if (closed) {
      // The portion before this copy follows the end in the same sorted order.
      for (const [way, place] of turning) {
        if (way >= own - same) break;
        const on = way + length;
        if (on - own > same) rows.push({ steps: (on - own) / unit, frame: place });
      }
      rows.push({ steps: length / unit, frame: rest });
    }
    return rows;
  };
}
