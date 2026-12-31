import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { DIGIT_EXIT } from "./DIGIT_EXIT";
import { findRowByPlace } from "./findRowByPlace";
import type { readHumanWeb } from "./readHumanWeb";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchInto } from "./sampleSketchInto";
import { sketchRingCenter } from "./sketchRingCenter";

/** Locate the webs where each facing pair of walls leaves a valley. */
export function webColumns(
  arm: IHumanSkinSketch,
  row: number,
  mirror: boolean,
  columns: Float64Array,
  roots: readonly { readonly sketch: IHumanSkinSketch }[],
  webs: readonly ReturnType<typeof readHumanWeb>[],
  spans: readonly number[],
): Float64Array | undefined {
  const n: number = arm.rows[0]!.length;
  const rim: Float64Array = new Float64Array(3 * n);
  for (let c: number = 0; c < n; ++c)
    sampleSketchInto(arm, row, c, mirror, rim, 3 * c);

  // Project the actual facing walls along each interdigit axis. Their
  // midpoint accounts for unequal widths even on the big-toe side.
  const last: number = roots.length - 1;
  const centres: (AutoMovieVector3Tuple | undefined)[] = new Array(roots.length);
  const centre = (i: number): AutoMovieVector3Tuple => {
    const digit: IHumanSkinSketch = roots[i]!.sketch;
    centres[i] ??= sketchRingCenter(digit, findRowByPlace(resolveSketchPlaces(digit), DIGIT_EXIT), mirror);
    return centres[i];
  };
  const signed = (column: number, left: number, right: number): number => {
    const web = right === left + 1 ? webs[left] : undefined;
    let distance: number = 0;
    if (web) {
      for (let i: number = 0; i < 3; ++i)
        distance += (rim[3 * column + i]! - web.point[i]!) * web.across[i]!;
      return distance;
    }
    const a: AutoMovieVector3Tuple = centre(left);
    const b: AutoMovieVector3Tuple = centre(right);
    for (let i: number = 0; i < 3; ++i)
      distance += (rim[3 * column + i]! - (a[i]! + b[i]!) / 2) * (b[i]! - a[i]!);
    return distance;
  };
  let lo: number = 0;
  let hi: number = 0;
  let min: number = signed(0, 0, last);
  let max: number = min;
  for (let c: number = 1; c < n; ++c) {
    const value: number = signed(c, 0, last);
    if (value < min) {
      min = value;
      lo = c;
    }
    if (value > max) {
      max = value;
      hi = c;
    }
  }
  if (lo === hi) return undefined;
  const delta: number = columns[1]! - columns[0]!;
  const forward: number = Math.sign(delta - n * Math.round(delta / n));
  const target: Float64Array = new Float64Array(columns.length);
  for (const side of [1, -1]) {
    const dir: number = side * forward;
    const length: number = (n + dir * (hi - lo)) % n;
    let begin: number = 0;
    let from: number = 0;
    let end: number = 0;
    for (let i: number = 0; i < roots.length; ++i) {
      end += spans[i]!;
      let to: number = length;
      if (i < last) {
        const at = (step: number): number => signed((lo + dir * step + n) % n, i, i + 1);
        let j: number = Math.floor(from) + 1;
        while (j < length && at(j) < 0) ++j;
        const a: number = at(j - 1);
        const b: number = at(j);
        // A recessed root can miss this face of the rim. Divide only
        // the unmeasured span between its two neighbouring crossings.
        if (a >= 0 || b < 0) continue;
        to = j - 1 - a / (b - a);
        if (to <= from || to >= length) continue;
      }
      for (let k: number = begin; k <= end; ++k) {
        const column: number = (side * k + columns.length) % columns.length;
        const place: number = from + (to - from) * ((k - begin) / (end - begin));
        target[column] = (lo + dir * place + n) % n;
      }
      begin = end;
      from = to;
    }
  }
  return target;
}
