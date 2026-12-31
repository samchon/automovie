import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import { boundImplicitBend } from "./boundImplicitBend";
import { measureHermiteBend } from "./measureHermiteBend";

/**
 * Count the samples along each axis of a field's box from the deviation that its
 * surface may have between them.
 *
 * A linear step of the width e misses a function by e^2 / 8 of its second
 * derivative, and three axes add up. The compact field has the slope 15 / (16 r)
 * on the surface. Its second derivative is that slope times the bend H of the
 * distance, whose three axes sum to sqrt(3) |H| at most, and beside it at most
 * the bend of the compact map alone, 8 / sqrt(27) over r of the same slope. So
 * the surface moves by d = e^2 / 8 (sqrt(3) |H| + 8 / (sqrt(27) r)) at most, and
 * the count follows from e in one step.
 *
 * H is read at the centres of the field, which lie on the surface, for a slope of
 * one. `boundImplicitBend` then raises the bend to what holds in the whole box, for
 * the slope that the field has there. So the field between the samples differs
 * from the fitted one by no more than that of a surface moved by the deviation.
 * Where the fitted distance rises by g per metre, its surface moves by 1 / g of it.
 */
export function countImplicitSamples(
  field: IAutoMovieImplicitRegion, deviation: number,
): [number, number, number] {
  const estimate: number = Math.sqrt(3) * measureHermiteBend(field) +
    8 / (Math.sqrt(27) *
    field.radius);
  const bend: number = boundImplicitBend(field, deviation, estimate);
  const width: number = Math.sqrt(8 * deviation / bend);
  const along = (axis: 0 | 1 | 2): number =>
    1 +
      Math.max(1, Math.ceil((field.bounds[axis + 3]! - field.bounds[axis]!) / width));
  return [along(0), along(1), along(2)];
}
