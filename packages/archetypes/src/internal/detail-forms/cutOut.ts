import type { ICellDress } from "./ICellDress";

/**
 * A straight body along one axis whose outline runs from corner to corner.
 *
 * @param span From where to where along the axis.
 * @param corners Places along Z and Y across X, along X and Z across Y, and along X and Y
 *   across Z, round the outline.
 */
export function cutOut(
  axis: ICellDress.Axis,
  span: ICellDress.Span,
  corners: readonly (readonly [ICellDress.Place, ICellDress.Place])[],
): ICellDress.ILofted {
  const outline = corners.map((at) => ({ at, corner: true }));
  return { axis, sections: span.map((station) => ({ station, outline })) };
}
