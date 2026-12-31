import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISharedContact } from "./ISharedContact";

/**
 * Take the parts of a whole force that a contact may bear by a parallel force,
 * intersecting all declared bounds (`share`, `force`, `most`) with `[0, 1]`.
 *
 * Its stated force and its limit count along its normal, so a part `b` of `R` presses
 * with `b (R . normal)`. A contact that holds in every direction has no normal, and
 * the whole force counts.
 *
 * Returns `null` whenever simultaneous bounds are declared (e.g. `share` + `most`,
 * `force` + `most`, `share` + `force`), any declared bound is negative, or a normal
 * bound cannot be projected onto a positive pressed force, so callers decline the
 * parallel-force shortcut and route through the full contact rows.
 */
export function readContactShare(
  { normal, share, force, most }: Pick<IAutoMovieResolvedContact, "normal" | "share" | "force" | "most">,
  whole: IAutoMovieVector3,
): Pick<ISharedContact, "least" | "most"> | null {
  const count: number =
    (share !== null ? 1 : 0) +
    (force !== null ? 1 : 0) +
    (most !== null ? 1 : 0);
  if (count > 1) return null;
  if (
    (share !== null && share < 0) ||
    (force !== null && force < 0) ||
    (most !== null && most < 0)
  )
    return null;

  let least: number = 0;
  let upper: number = 1;
  if (share !== null) {
    least = Math.max(least, share);
    upper = Math.min(upper, share);
  }
  if (force !== null || most !== null) {
    const pressed: number = normal ? AutoMovieGeometryVector3.dot(whole, normal) : AutoMovieGeometryVector3.length(whole);
    if (pressed <= 0) return null;
    if (force !== null) {
      const part: number = force / pressed;
      least = Math.max(least, part);
      upper = Math.min(upper, part);
    }
    if (most !== null) upper = Math.min(upper, most / pressed);
  }
  return { least, most: upper };
}
