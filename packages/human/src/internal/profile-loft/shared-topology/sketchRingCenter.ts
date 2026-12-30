import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/** Compute centroid of a sketch ring at integer or fractional row `rowF`. */
export function sketchRingCenter(
  sketch: IHumanSkinSketch,
  rowF: number,
  mirrorX: boolean = false,
): AutoMovieVector3Tuple {
  const r: number = Math.max(0, Math.min(sketch.rows.length - 1, Math.round(rowF)));
  const row = sketch.rows[r]!;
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
