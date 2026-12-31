import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { mixPoint } from "./mixPoint";

/** Compute centroid of a sketch ring at integer or fractional row `rowF`. */
export function sketchRingCenter(
  sketch: IHumanSkinSketch,
  rowF: number,
  mirrorX: boolean = false,
): AutoMovieVector3Tuple {
  // A finger web and the nail projection must use the same section as
  // sampleSketchInto. Averaging commutes with linear interpolation.
  const n: number = sketch.rows.length;
  const row: number = sketch.start === undefined
    ? ((rowF % n) + n) % n
    : Math.max(0, Math.min(n - 1, rowF));
  const r: number = Math.floor(row);
  const first = centre(sketch.rows[r]!, mirrorX);
  if (row === r) return first;
  return mixPoint(first, centre(sketch.rows[(r + 1) % n]!, mirrorX), row - r);
}

function centre(
  row: readonly AutoMovieVector3Tuple[],
  mirrorX: boolean,
): AutoMovieVector3Tuple {
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  for (let c: number = 0; c < row.length; ++c) {
    const p = row[c]!;
    sx += p[0];
    sy += p[1];
    sz += p[2];
  }
  const inv: number = 1 / row.length;
  return [mirrorX ? -sx * inv : sx * inv, sy * inv, sz * inv];
}
