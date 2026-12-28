import type { IAutoMovieModelProducts } from "@automovie/interface";

/**
 * The box about several boxes.
 *
 * @throws {RangeError} When there is none.
 */
export function aroundBoxes(
  boxes: readonly IAutoMovieModelProducts.IExtent[],
): IAutoMovieModelProducts.IExtent {
  if (!boxes.length) throw new RangeError("No model parts carry a rest extent");
  const min = { ...boxes[0]!.min };
  const max = { ...boxes[0]!.max };
  for (const box of boxes) for (const axis of ["x", "y", "z"] as const) {
    min[axis] = Math.min(min[axis], box.min[axis]);
    max[axis] = Math.max(max[axis], box.max[axis]);
  }
  return { min, max };
}
