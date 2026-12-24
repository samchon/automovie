import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

const OK_STRUCTURE: IAutoMovieResult<null, IAutoMovieGeometryError> =
  Object.freeze({ success: true, value: null });

/** Admit the declared station domain and its cap supports. */
export function structure(
  source: IAutoMovieLoftViewSource.ISource,
): IAutoMovieResult<null, IAutoMovieGeometryError> {
  const d0: number = source.domain[0];
  const d1: number = source.domain[1];
  const caps: IAutoMovieLoftViewSource.ISource["caps"] = source.caps;
  const capCount: number = caps.length;
  if (d1 <= d0 || capCount > 2)
    return refuseGeometry("surface", "The present view source is malformed.");
  if (capCount === 0) return OK_STRUCTURE;
  let seenLower: boolean = false;
  let seenUpper: boolean = false;
  let lowerNear: number | null = null;
  let upperNear: number | null = null;
  let bothFiniteSpans: boolean = capCount === 2;
  for (let i: number = 0; i < capCount; ++i) {
    const entry: IAutoMovieLoftViewSource.ISource["caps"][number] = caps[i]!;
    const pole: number = entry.pole;
    if (pole === d0) {
      if (seenLower)
        return refuseGeometry("surface", "A present cap has no unique declared domain endpoint.");
      seenLower = true;
    } else if (pole === d1) {
      if (seenUpper)
        return refuseGeometry("surface", "A present cap has no unique declared domain endpoint.");
      seenUpper = true;
    } else {
      return refuseGeometry(
        "surface",
        "A present cap has no unique declared domain endpoint.",
      );
    }
    if (entry.span === null) {
      if (entry.near !== null)
        return refuseGeometry("surface", "A constant cap has an inconsistent support endpoint.");
      bothFiniteSpans = false;
    } else if (
      entry.span <= 0 ||
      entry.near === null ||
      entry.span !== Math.abs(entry.near - pole) ||
      (pole === d0 ? entry.near <= pole : entry.near >= pole)
    ) {
      return refuseGeometry(
        "surface",
        "A present cap has no consistent positive source-knot span.",
      );
    } else if (pole === d0) {
      lowerNear = entry.near;
    } else {
      upperNear = entry.near;
    }
  }
  if (bothFiniteSpans && lowerNear! > upperNear!)
    return refuseGeometry(
      "surface",
      "Present cap supports overlap and do not admit a regular maximum source2.",
    );
  return OK_STRUCTURE;
}
