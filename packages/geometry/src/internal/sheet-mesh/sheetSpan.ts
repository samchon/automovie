import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISheetForm } from "./ISheetForm";

/**
 * Lower bound in metres on the diameter of the placed sheet outlines.
 *
 * Measure from the first corner in declaration order. Even on a folded
 * sheet, the farthest corner from it spans at least half the diameter
 * before rounding. Empty and coincident outlines give zero.
 */
export function sheetSpan(forms: readonly ISheetForm[]): number {
  let anchor: IAutoMovieVector3 | undefined;
  let ax: number = 0;
  let ay: number = 0;
  let az: number = 0;
  let reach: number = 0;
  let span: number = 0;
  for (const form of forms) {
    const { outline } = form;
    if (!outline.length) continue;
    const { origin, along, across } = form;
    // Subtract origins first so a common translation costs no precision.
    // Six terms per axis and three axes fit after scaling by 1/16.
    const first: IAutoMovieVector3 = anchor ?? origin;
    const dx: number = origin.x / 16 - first.x / 16;
    const dy: number = origin.y / 16 - first.y / 16;
    const dz: number = origin.z / 16 - first.z / 16;
    let base: number = Math.max(reach, hypotBinary64(dx, dy, dz));
    for (const point of outline) {
      const x: number = point.x / 16;
      const z: number = point.z / 16;
      const u: number = x * along.x + z * across.x;
      const v: number = x * along.y + z * across.y;
      const w: number = x * along.z + z * across.z;
      if (!anchor) {
        anchor = origin;
        ax = u;
        ay = v;
        az = w;
        reach = Math.max(Math.abs(x), Math.abs(z));
        base = reach;
        continue;
      }
      const distance: number = hypotBinary64(dx + (u - ax), dy + (v - ay), dz + (w - az));
      // Five terms per component, each through at most four roundings.
      // In units of half an epsilon times the largest input, the vector
      // error is below 36 and the norm adds at most 6 times 5. Reserve
      // 128 for these, the final subtraction and subnormal rounding.
      const scale: number = Math.max(base, Math.abs(x), Math.abs(z));
      const error: number = 64 * Number.EPSILON * scale + 64 * Number.MIN_VALUE;
      span = Math.max(span, distance - error);
    }
  }
  // The span can exceed the largest representable distance in metres.
  return Math.min(Number.MAX_VALUE, span * 16);
}
