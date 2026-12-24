
import { samePrimal } from "./samePrimal";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

/** Check the control and weight snapshot, ignoring unused Hessians. */
export function patchMatches(
  a: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> | null,
  b: IAutoMovieConicHermite.IPatch | null,
): boolean {
  if (a === null || b === null) return a === null && b === null;
  if (
    a.angle !== b.angle ||
    !samePrimal(a.extent, b.extent) ||
    !samePrimal(a.deficit, b.deficit) ||
    !samePrimal(a.height, b.height) ||
    !samePrimal(a.native, b.native) ||
    !samePrimal(a.curvature, b.curvature) ||
    a.points.length !== 4 ||
    b.points.length !== 4 ||
    a.weights.length !== 4 ||
    b.weights.length !== 4
  )
    return false;
  for (let i: number = 0; i < 4; i++) {
    const point: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] = a.points[i]!;
    const numeric: readonly [number, number] = b.points[i]!;
    if (
      !samePrimal(point[0], numeric[0]) ||
      !samePrimal(point[1], numeric[1]) ||
      !samePrimal(a.weights[i]!, b.weights[i]!)
    )
      return false;
  }
  return true;
}
