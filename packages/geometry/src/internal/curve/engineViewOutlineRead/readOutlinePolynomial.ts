
import { readNaturalSpline } from "../../curve-interpolation/readNaturalSpline";
import { read } from "../engineViewHermite/read";
import type { IOutlineStation } from "./IOutlineStation";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

/** Read a non-pole outline's value and parameter derivatives in one span. */
export function readOutlinePolynomial(
  outline: IAutoMovieViewOutline.IOutline,
  x: number,
  hint?: IOutlineStation,
): [number, number, number] {
  return outline.hermite === undefined
    ? readNaturalSpline(outline.spline, x, hint)
    : read(outline.hermite, x);
}
