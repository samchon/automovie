
import { same } from "./same";
import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/**
 * Tell whether a layer still matches its source binding.
 *
 * Rows compare in their original getter order, and every row must share one
 * width.
 */
export function fits(
  layer: IAutoMovieLoftChain.ILayer,
  binding: IAutoMovieLoftSectionSourceBinding,
  expectedWidth?: number,
): boolean {
  if (binding.station !== layer.y) return false;
  const value: number[] = layer.coefficients;
  const valueSnapshot: unknown = binding.value;
  if (
    value.length === 0 ||
    value.length % 2 !== 0 ||
    (expectedWidth !== undefined && value.length !== expectedWidth) ||
    !same(value, valueSnapshot, true)
  )
    return false;
  const slope: number[] = layer.slopes;
  const slopeSnapshot: unknown = binding.slope;
  if (slope.length !== value.length || !same(slope, slopeSnapshot, true))
    return false;
  const curvature: number[] | null = layer.curvatures ?? null;
  const curvatureSnapshot: unknown = binding.curvature;
  return curvature === null
    ? curvatureSnapshot === null
    : curvature.length === value.length &&
        same(curvature, curvatureSnapshot, true);
}
