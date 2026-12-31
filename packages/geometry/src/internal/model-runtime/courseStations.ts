import type { IAutoMovieTransform } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { searchSorted } from "../sorted-search/searchSorted";
import { distance } from "../vectors/vector3/distance";
import type { ICoursePath } from "./ICoursePath";
import { sharedCourseStations } from "./sharedCourseStations";

interface IStation {
  readonly steps: number;
  readonly frame: IAutoMovieTransform;
}

/** Share the turning frames between copies. Distances use the path's own length
 * along curves, and the chord between successive explicit places.
 *
 * On a path with a `chain` every copy after the first turns in the copy before it, so its
 * frames stand at their shared pin as if that copy stayed at rest. */
export function courseStations(
  course: {
    readonly path: ICoursePath;
    readonly count: number;
    readonly closed: boolean;
    readonly copyFrame: (index: number) => IAutoMovieTransform;
    readonly spacing: number;
    readonly frame: (way: number) => IAutoMovieTransform;
    readonly origin?: () => IAutoMovieTransform;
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
  if (path.chain) {
    const chain = path.chain;
    let rows: readonly (readonly IStation[])[] | undefined;
    return (copy) => {
      if (closed) throw new RangeError("Shared link ends require open travel");
      rows ??= sharedCourseStations(path, chain, count, spacing, metres, copyFrame, course.origin?.());
      return rows[copy]!;
    };
  }
  const unit = metres ? 1 : spacing;
  // Travel can close an open path. Its last copy returns straight to the
  // first, in one step or by the chord in metres. The unoccupied tail of
  // the open path is then outside the trip.
  const returns = closed && !path.closed;
  const end = returns ? Math.min(path.length, (count - 1) * spacing) : path.length;
  const length = returns ? end + (metres
    ? distance(copyFrame(0).translation, copyFrame(count - 1).translation)
    : spacing) : end;
  // Check the chord before seam sampling can hide a return of zero length.
  if (returns && metres && length === end)
    return () => {
      throw new RangeError("Distance travel needs a straight return of positive length");
    };
  const same = weldDistance(length);
  const turningIndex = new Map<number, number>();
  const turningWays: number[] = [];
  const turningFrames: IAutoMovieTransform[] = [];
  const recordTurning = (way: number, place: IAutoMovieTransform): void => {
    const existing: number | undefined = turningIndex.get(way);
    if (existing !== undefined) {
      turningFrames[existing] = place;
      return;
    }
    turningIndex.set(way, turningWays.length);
    turningWays.push(way);
    turningFrames.push(place);
  };
  for (const way of path.ways) {
    if (way > end || (path.closed && way === end)) break;
    // Both ends of a lap can yield the same link sample a few ulps apart.
    // Merge them before subtracting each copy's position rounds them together.
    if (metres && turningWays.length && way - turningWays.at(-1)! <= same) continue;
    const index = Math.round(way / spacing);
    recordTurning(way, index < count && index * spacing === way ? copyFrame(index) : frame(way));
  }
  if (returns && !turningIndex.has(end)) recordTurning(end, copyFrame(count - 1));
  return (copy) => {
    const own = Math.min(end, copy * spacing);
    const restIdx: number | undefined = turningIndex.get(own);
    const rest = restIdx !== undefined ? turningFrames[restIdx]! : copyFrame(copy);
    const rows: IStation[] = [];
    const start = { steps: 0, frame: rest };
    if (closed) {
      rows.push(start);
      // Binary-search past the leading prefix instead of linearly scanning every turning row.
      const firstAfter: number = searchSorted(turningWays, own + same, "right");
      const upper: number = own + length - same;
      for (let i: number = firstAfter; i < turningWays.length; ++i) {
        const way: number = turningWays[i]!;
        if (way > upper) break;
        if (Math.abs(way - own) > same)
          rows.push({ steps: (way - own) / unit, frame: turningFrames[i]! });
      }
      // The portion before this copy follows the end in the same sorted order.
      const wrapLimit: number = own - same;
      for (let i: number = 0; i < turningWays.length; ++i) {
        const way: number = turningWays[i]!;
        if (way >= wrapLimit) break;
        const on = way + length;
        if (on - own > same) rows.push({ steps: (on - own) / unit, frame: turningFrames[i]! });
      }
      rows.push({ steps: length / unit, frame: rest });
      return rows;
    }
    const split: number = searchSorted(turningWays, own, "right");
    for (let i: number = 0; i < split; ++i) {
      const way: number = turningWays[i]!;
      if (own - way > same) rows.push({ steps: (way - own) / unit, frame: turningFrames[i]! });
    }
    rows.push(start);
    for (let i: number = split; i < turningWays.length; ++i) {
      const way: number = turningWays[i]!;
      if (way - own > same) rows.push({ steps: (way - own) / unit, frame: turningFrames[i]! });
    }
    return rows;
  };
}
