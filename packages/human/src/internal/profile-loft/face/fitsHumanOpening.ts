import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanNostrilCentre } from "./humanNostrilCentre";

/**
 * A replacement cut must straddle its site and have open sections wound in
 * the direction of the measured cut. Both section planes have a horizontal
 * x axis. Count crossings in that plane to locate the eye or nostril centre.
 *
 * A passage may turn behind its opening. The nostril's second section
 * forms the exposed rim. A socket has two posterior rings before the
 * equator used by the globe and lid connector.
 * Neighbouring sections must reach one another.
 */
export function fitsHumanOpening(
  { rows, detail, start, end }: IHumanSkinSketch,
  site: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  winding: 1 | -1,
  tilt?: number,
): boolean {
  if (!start || !end || !Number.isFinite(detail) || detail <= 0 || rows.length < 3 || rows[0]!.length < 3 ||
    !start.every(Number.isFinite) || !end.every(Number.isFinite))
    return false;
  if (
    V.dot(V.sub(start, site), direction) >= 0 ||
    V.dot(V.sub(end, site), direction) <= 0
  )
    return false;
  const height = (point: AutoMovieVector3Tuple): number =>
    (point[1] - site[1]) * direction[2] - (point[2] - site[2]) * direction[1];
  let prior: { row: IHumanSkinSketch["rows"][number]; middle: AutoMovieVector3Tuple; reach: number } | undefined;
  for (let section = 0; section < rows.length; ++section) {
    const row = rows[section]!;
    if (row.length !== rows[0]!.length) return false;
    let previous: AutoMovieVector3Tuple = row.at(-1)!;
    let y: number = height(previous);
    // In a nostril y is minus the distance ahead. Undo the tilt before
    // following the medial lean of the passage at this section.
    const centre: number = tilt === undefined
      ? site[0]
      : humanNostrilCentre(
          site[0],
          tilt * y - V.dot(V.sub(previous, site), direction),
        );
    let x: number = previous[0] - centre;
    let area: number = 0;
    let turns: number = 0;
    let distinct: boolean = !prior;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    const ring: AutoMovieVector2Tuple[] = [];
    for (let i: number = 0; i < row.length; ++i) {
      const point: AutoMovieVector3Tuple = row[i]!;
      if (!Number.isFinite(point[0]) || !Number.isFinite(point[1]) || !Number.isFinite(point[2])) return false;
      if (!distinct) {
        const other: AutoMovieVector3Tuple = prior!.row[i]!;
        distinct =
          point[0] !== other[0] || point[1] !== other[1] || point[2] !== other[2];
      }
      if (
        point[0] === previous[0] &&
        point[1] === previous[1] &&
        point[2] === previous[2]
      )
        return false;
      const nextX: number = point[0] - centre;
      const nextY: number = height(point);
      if (!Number.isFinite(nextY) || (x === nextX && y === nextY)) return false;
      ring.push([point[0], nextY]);
      const cross: number = x * nextY - y * nextX;
      area += cross;
      if (y <= 0 && nextY > 0 && cross > 0) ++turns;
      if (y > 0 && nextY <= 0 && cross < 0) --turns;
      previous = point;
      x = nextX;
      y = nextY;
      sx += point[0] - site[0];
      sy += point[1] - site[1];
      sz += point[2] - site[2];
    }
    if (!distinct || (turns !== 0 && turns !== winding) || winding * area <= 0) return false;
    if (section === (tilt === undefined ? 2 : 1) && turns !== winding) return false;
    if (!simple(ring)) return false;
    const scale = 1 / row.length;
    const middle: AutoMovieVector3Tuple = [
      site[0] + sx * scale, site[1] + sy * scale, site[2] + sz * scale,
    ];
    const reach: number = row.reduce((far, point) => Math.max(far, V.norm(V.sub(point, middle))), 0);
    if (prior && V.norm(V.sub(middle, prior.middle)) > prior.reach + reach) return false;
    prior = { row, middle, reach };
  }
  return true;
}

/** A spur can retrace its edge without changing either area or winding. */
function simple(row: readonly AutoMovieVector2Tuple[]): boolean {
  const n = row.length;
  for (let i = 0; i < n; ++i) {
    const a = row[i]!;
    const b = row[(i + 1) % n]!;
    const next = row[(i + 2) % n]!;
    if (M.orient2d(a, b, next) === 0 &&
      (next[0] - b[0]) * (a[0] - b[0]) + (next[1] - b[1]) * (a[1] - b[1]) > 0)
      return false;
    const low = Math.min(a[0], b[0]);
    const high = Math.max(a[0], b[0]);
    const bottom = Math.min(a[1], b[1]);
    const top = Math.max(a[1], b[1]);
    for (let j = i + 2; j < (i === 0 ? n - 1 : n); ++j) {
      const c = row[j]!;
      const d = row[(j + 1) % n]!;
      if (Math.max(c[0], d[0]) < low || Math.min(c[0], d[0]) > high ||
        Math.max(c[1], d[1]) < bottom || Math.min(c[1], d[1]) > top) continue;
      if (Math.sign(M.orient2d(a, b, c)) * Math.sign(M.orient2d(a, b, d)) <= 0 &&
        Math.sign(M.orient2d(c, d, a)) * Math.sign(M.orient2d(c, d, b)) <= 0)
        return false;
    }
  }
  return true;
}
