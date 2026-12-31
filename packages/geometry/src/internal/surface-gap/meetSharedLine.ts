import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceLinePart } from "./ISurfaceLinePart";
import { SURFACE_DRIFT_ANGLE } from "./SURFACE_DRIFT_ANGLE";
import { coversSurface } from "./coversSurface";

/** Sine from which on a border cuts a line at a place that its own tolerance leaves certain. */
const GRAZE: number = 1e-4;

/**
 * Find the length that an edge of one surface shares with an edge or a face of the other one, and what
 * bounds it at both ends.
 *
 * @param lines All features on the side of the edge.
 * @param bases All features on the other side.
 * @param close Metres within which two borders lie on each other.
 * @param near Metres within which two edges alongside each other are one line.
 * @returns The length, `null` where they share none, and `ridge` where the edge lies on an outer border of the face, or
 *   where outer borders of both end it at one place.
 */
export function meetSharedLine(
  line: ISurfaceFeature,
  lines: readonly ISurfaceFeature[],
  base: ISurfaceFeature,
  bases: readonly ISurfaceFeature[],
  close: number,
  near: number,
): ISurfaceLinePart | "ridge" | null {
  const pu: number = line.points[0]!, pv: number = line.points[1]!;
  const alongU: number = line.points[2]! - pu, alongV: number = line.points[3]! - pv;
  const long: number = hypotBinary64(alongU, alongV);
  const eu: number = alongU / long, ev: number = alongV / long;
  /** Places where the other feature ends the line, at its start and at its end: the way, the sine and the outward normal. */
  const cuts: readonly [IEnd[], IEnd[]] = [[], []];
  const { points } = base;
  if (points.length === 4) {
    const fu: number = points[2]! - points[0]!, fv: number = points[3]! - points[1]!;
    const wide: number = hypotBinary64(fu, fv);
    if (Math.abs(eu * fv - ev * fu) > SURFACE_DRIFT_ANGLE * wide) return null;
    const from: number = (points[0]! - pu) * eu + (points[1]! - pv) * ev;
    const to: number = (points[2]! - pu) * eu + (points[3]! - pv) * ev;
    if (Math.abs((points[0]! - pu) * ev - (points[1]! - pv) * eu) > near) return null;
    cuts[0].push({ way: Math.min(from, to), sine: 1, gu: -eu, gv: -ev });
    cuts[1].push({ way: Math.max(from, to), sine: 1, gu: eu, gv: ev });
  } else {
    for (let i: number = 0; i < points.length; i += 2) {
      const j: number = i + 2 < points.length ? i + 2 : 0;
      const du: number = points[j]! - points[i]!, dv: number = points[j + 1]! - points[i + 1]!;
      const wide: number = hypotBinary64(du, dv);
      if (wide === 0) continue;
      const gu: number = dv / wide, gv: number = -du / wide;
      // How deep the start of the line lies in the face, and how that falls along it.
      const deep: number = (points[i]! - pu) * gu + (points[i + 1]! - pv) * gv;
      const fall: number = eu * gu + ev * gv;
      if (Math.abs(fall) > GRAZE) {
        cuts[fall > 0 ? 1 : 0].push({ way: deep / fall, sine: Math.abs(fall), gu, gv });
        continue;
      }
      const other: number = deep - long * fall;
      if (Math.max(deep, other) <= -close) return null;
      if (Math.min(deep, other) >= close) continue;
      if (Math.abs(deep) > close || Math.abs(other) > close) return "ridge";
      cuts[0].push({ way: -Infinity, sine: 0, gu, gv });
    }
  }
  const from: number = cuts[0].reduce((most, { way }) => Math.max(most, way), 0);
  const to: number = cuts[1].reduce((least, { way }) => Math.min(least, way), long);
  if (to - from <= 4 * close) return null;

  // Along a border only a face on its other side keeps the line in the surface.
  for (const { sine, gu, gv } of cuts[0]) {
    if (sine > 0) continue;
    const eighth: number = (to - from) / 8;
    const su: number = pu + 4 * close * gu, sv: number = pv + 4 * close * gv;
    if (
      !coversSurface(
        bases,
        su + (from + eighth) * eu, sv + (from + eighth) * ev,
        su + (to - eighth) * eu, sv + (to - eighth) * ev,
        close,
      )
    )
      return "ridge";
  }
  const start = endAt(from, -1), stop = endAt(to, 1);
  if (start === "ridge" || stop === "ridge") return "ridge";
  return { direction: [eu, ev], from: [pu + from * eu, pv + from * ev], length: to - from, ends: [start, stop] };

  /** What bounds the line at one end. */
  function endAt(way: number, sign: 1 | -1): ISurfaceLinePart["ends"][number] | "ridge" {
    const all: readonly IEnd[] = cuts[sign < 0 ? 0 : 1].filter(({ way: other, sine }) =>
      sine > 0 && Math.abs(other - way) * sine <= close);
    const least: number = all.reduce((most, { sine }) => Math.min(most, sine), 1);
    const step: number = way + sign * 8 * close / least;
    const u: number = pu + step * eu, v: number = pv + step * ev;
    const own: boolean = Math.abs((sign < 0 ? 0 : long) - way) * least <= close &&
      !coversSurface(lines, u, v, u, v, 2 * close);
    const cut: boolean = all.length > 0 && !coversSurface(bases, u, v, u, v, 2 * close);
    if (!own) {
      if (!cut) return { type: "none", gu: 0, gv: 0, sine: 1 };
      const { gu, gv, sine } = all[0]!;
      // Beyond a corner of the face either border may end the line next.
      return all.some((other) => Math.abs(other.gu * gv - other.gv * gu) > SURFACE_DRIFT_ANGLE)
        ? "ridge"
        : { type: "base", gu, gv, sine };
    }
    return cut ? "ridge" : { type: "line", gu: 0, gv: 0, sine: 1 };
  }
}

/** A place where the other feature ends the line. */
interface IEnd {
  readonly way: number;
  readonly sine: number;
  readonly gu: number;
  readonly gv: number;
}
