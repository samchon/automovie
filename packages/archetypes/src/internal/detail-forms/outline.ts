import type { ICellDress } from "./ICellDress";

/**
 * A rectangle in a section plane, sharp or turned round its four corners.
 *
 * @param first From where to where along the plane's first axis.
 * @param second From where to where along its second axis.
 * @param radius Radius of the corners in shares of the cell's shortest side.
 */
export function outline(
  first: ICellDress.Span,
  second: ICellDress.Span,
  radius: number = 0,
): ICellDress.IRectangle {
  return { first, second, ...(radius !== 0 && { radius }) };
}
