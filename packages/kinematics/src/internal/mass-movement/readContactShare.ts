import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ISharedContact } from "./ISharedContact";

/**
 * Take the parts of a whole force that a contact may bear by a parallel force.
 *
 * Its stated force and its limit count along its normal, so a part `b` of `R` presses
 * with `b (R . normal)`. A contact that holds in every direction has no normal, and
 * the whole force counts.
 */
export function readContactShare(
  { normal, share, force, most }: Pick<IAutoMovieResolvedContact, "normal" | "share" | "force" | "most">,
  whole: Vector,
): Pick<ISharedContact, "least" | "most"> {
  if (share !== null) return { least: share, most: share };
  const pressed: number = normal ? V.dot(whole, normal) : V.length(whole);
  if (force !== null) return { least: force / pressed, most: force / pressed };
  return { least: 0, most: most === null ? 1 : Math.min(1, most / pressed) };
}
