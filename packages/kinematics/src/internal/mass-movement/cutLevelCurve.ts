import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassSpan } from "./IMassSpan";

/**
 * Read a curve of a vector over a span within one of its pieces, in level axes, from the
 * begin of the span on.
 *
 * The piece is the one in the middle of the span, because a cut may stand beside a knot
 * by the rounding of its second. Outside its times a curve keeps the value of the
 * nearest end.
 *
 * @param turn Turns vectors.
 * @param set Turns places, for a curve of a place.
 */
export function cutLevelCurve(
  curve: IAutoMovieStagedCurve,
  { begin, end }: Pick<IMassSpan, "begin" | "end">,
  turn: ILevelFrame,
  set: ILevelFrame = turn,
): ILevelPolynomials {
  const { piece, pass, seconds, outside } = Cubic.locateCurvePiece(curve.times, (begin + end) / 2, "right", curve.repeats?.count ?? 1);
  const world: Float64Array = new Float64Array(12);
  for (let axis: number = 0; axis < 3; ++axis) {
    Cubic.restartCubicPiece(world, 4 * axis, curve.coefficients, 4 * (curve.width * piece + axis), outside ? seconds : seconds - (end - begin) / 2);
    if (curve.repeats) world[4 * axis]! += pass * curve.repeats.rise[axis]!;
    if (outside) world.fill(0, 4 * axis + 1, 4 * axis + 4);
  }
  const orders = [0, 1, 2, 3].map((order) => (order === 0 ? set : turn).enter({ x: world[order]!, y: world[4 + order]!, z: world[8 + order]! }));
  return { x: orders.map(({ x }) => x), y: orders.map(({ y }) => y), z: orders.map(({ z }) => z) };
}
