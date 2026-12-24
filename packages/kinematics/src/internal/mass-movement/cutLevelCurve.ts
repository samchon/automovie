import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassSpan } from "./IMassSpan";
import { cutCurveNumbers } from "./cutCurveNumbers";

/**
 * Read a curve of a vector over a span within one of its pieces, in level axes, from the
 * begin of the span on.
 *
 * @param turn Turns vectors.
 * @param set Turns places, for a curve of a place.
 */
export function cutLevelCurve(
  curve: IAutoMovieStagedCurve,
  span: Pick<IMassSpan, "begin" | "end">,
  turn: ILevelFrame,
  set: ILevelFrame = turn,
): ILevelPolynomials {
  const [x, y, z]: readonly (readonly number[])[] = cutCurveNumbers(
    curve,
    span,
  );
  const orders = [0, 1, 2, 3].map((order) =>
    (order === 0 ? set : turn).enter({
      x: x![order]!,
      y: y![order]!,
      z: z![order]!,
    }),
  );
  return {
    x: orders.map(({ x }) => x),
    y: orders.map(({ y }) => y),
    z: orders.map(({ z }) => z),
  };
}
