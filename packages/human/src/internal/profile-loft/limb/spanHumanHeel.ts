import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Greatest breadth on the level jaws behind the ankle. Rows give across, height and forward in millimetres. */
export function spanHumanHeel(
  row: (i: number) => readonly AutoMovieVector3Tuple[], last: number, low: number, high: number,
): { breadth: number; height: number } | null {
  const levels = Array.from({ length: LEVELS + 1 }, (_, step) => ({
    height: low + (high - low) * step / LEVELS,
    inner: Infinity,
    outer: -Infinity,
  }));
  if (high < low) levels.reverse();
  let previous = row(0);
  const cut: AutoMovieVector3Tuple[] = [];
  for (let i = 1; i <= last; ++i) {
    const current = row(i);
    for (let j = 0; j < previous.length; ++j) {
      const next = (j + 1) % previous.length;
      const a = previous[j]!;
      const b = previous[next]!;
      const c = current[next]!;
      const d = current[j]!;
      // Neither an edge nor a segment between cuts can reach behind
      // the ankle when all four corners lie in front of it.
      if (a[2] > 0 && b[2] > 0 && c[2] > 0 && d[2] > 0) continue;
      const bottom = Math.min(a[1], b[1], c[1], d[1]);
      const top = Math.max(a[1], b[1], c[1], d[1]);
      if (bottom >= levels[LEVELS]!.height || top < levels[0]!.height) continue;
      // The lower end of each edge is open, the upper end closed.
      let first = 0;
      let stop = levels.length;
      while (first < stop) {
        const middle = (first + stop) >>> 1;
        if (levels[middle]!.height <= bottom) first = middle + 1;
        else stop = middle;
      }
      for (let k = first; k < levels.length; ++k) {
        const jaws = levels[k]!;
        if (jaws.height > top) break;
        cut.length = 0;
        cross(cut, a, b, jaws.height);
        cross(cut, b, c, jaws.height);
        cross(cut, c, d, jaws.height);
        cross(cut, d, a, jaws.height);
        for (let p = 0; p < cut.length; ++p) {
          const point = cut[p]!;
          if (point[2] <= 0) take(jaws, point[0]);
          // End the outline in the ankle plane even between grid points.
          const other = cut[(p + 1) % cut.length]!;
          if (point[2] < 0 !== other[2] < 0)
            take(jaws, point[0] + (other[0] - point[0]) * point[2] / (point[2] - other[2]));
        }
      }
    }
    previous = current;
  }
  let breadth = 0;
  let height = low;
  for (const level of levels)
    if (level.outer - level.inner > breadth) {
      breadth = level.outer - level.inner;
      height = level.height;
    }
  return breadth > 0 ? { breadth, height } : null;
}

function cross(cut: AutoMovieVector3Tuple[], a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, level: number): void {
  if (a[1] < level !== b[1] < level)
    cut.push(V.add(a, V.scale(V.sub(b, a), (level - a[1]) / (b[1] - a[1]))));
}

function take(jaws: { inner: number; outer: number }, way: number): void {
  jaws.inner = Math.min(jaws.inner, way);
  jaws.outer = Math.max(jaws.outer, way);
}

/** Intervals between the ends of the range, about 2 mm on an adult. Near its greatest the breadth of a heavy man changes by 0.5 mm over 3.5. */
const LEVELS: number = 12;
