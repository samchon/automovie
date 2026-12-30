import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations";
import { MAX_TUBE_ROWS } from "./MAX_TUBE_ROWS";

type Station = IAutoMovieModelShapeTube.IStation;

/** Sample both radii at the same heights, keeping the edge treatments on authored rows. */
export function expandTubeIntervals(source: readonly Station[]): readonly Station[] {
  if (!source.some(({ ellipse }) => ellipse)) return source;
  let count = source.length;
  for (const [i, station] of source.entries()) {
    const span = station.ellipse;
    if (!span) continue;
    const next = source[i + 1];
    if (!next || !(next.y > station.y))
      throw new RangeError("An elliptical tube interval needs a next higher station");
    const { degrees, widest, intervals } = span;
    if (!(degrees >= 0 && degrees <= 90) || (widest !== "start" && widest !== "finish"))
      throw new RangeError("A tube ellipse needs a widest end and an angle from 0 to 90 degrees");
    if (!Number.isSafeInteger(intervals) || intervals < 1)
      throw new RangeError("A tube ellipse needs a positive whole number of intervals");
    count += intervals - 1;
    if (count > MAX_TUBE_ROWS) throw new RangeError("Tube station resolution exceeds capacity");
  }

  const rows: Station[] = [];
  let trig: Float64Array | undefined;
  for (const [i, station] of source.entries()) {
    if (!station.ellipse) {
      rows.push(station);
      continue;
    }
    const { ellipse: { widest, degrees, intervals }, ...start } = station;
    rows.push(start);
    if (intervals === 1) continue;
    const finish = source[i + 1]!;
    const wide = widest === "start" ? start : finish;
    const edge = widest === "start" ? finish : start;
    // Normalize sin(x) by x before dividing, including when the angle
    // or its fraction underflows. The double angle gives the height from
    // the same sine and cosine pair that gives the radial displacement.
    const half = degrees * (Math.PI / 360);
    let sinc = 1;
    let cosine = 1;
    if (half !== 0) {
      trig ??= new Float64Array(2);
      writeSineCosine(half, trig, 0);
      sinc = trig[0]! / half;
      cosine = trig[1]!;
    }
    for (let j = 1; j < intervals; ++j) {
      const t = (widest === "start" ? j : intervals - j) / intervals;
      const angle = t * half;
      let ratio = t;
      let height = t;
      if (angle !== 0 && trig) {
        writeSineCosine(angle, trig, 0);
        ratio = t * (trig[0]! / angle) / sinc;
        height = ratio * (trig[1]! / cosine);
      }
      const inset = ratio * ratio;
      const y = interpolate(wide.y, edge.y, height);
      if (!(y > rows.at(-1)!.y && y < finish.y))
        throw new RangeError("Elliptical tube stations collapse at this resolution");
      rows.push({
        y,
        outer: interpolate(wide.outer, edge.outer, inset),
        ...((wide.inner !== undefined || edge.inner !== undefined) && {
          inner: interpolate(wide.inner ?? 0, edge.inner ?? 0, inset),
        }),
      });
    }
  }
  return rows;
}

/** Interpolate from the nearer endpoint without overflowing an opposite-sign difference. */
function interpolate(a: number, b: number, t: number): number {
  if ((a < 0) !== (b < 0)) return (1 - t) * a + t * b;
  return t <= 0.5 ? a + (b - a) * t : b + (a - b) * (1 - t);
}
