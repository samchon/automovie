import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IFormBudget } from "./IFormBudget";

// A packed position or normal has three components. Array length is uint32.
// Check products before allocating even the first ring or direction table.
export function formCapacityFailure(
  vertices: number,
  indices: number,
  budget: IFormBudget,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null {
  if (!(Number.isSafeInteger(vertices) && vertices > 0 &&
    vertices * 3 <= 0xffff_ffff && vertices <= budget.vertices))
    return refuseGeometry("construction", "Form vertex count exceeds the available capacity.", {
      path: "$input.vertices", value: vertices,
      expected: `At most ${Math.min(budget.vertices, Math.floor(0xffff_ffff / 3))} vertices.`,
    });
  if (!(Number.isSafeInteger(indices) && indices >= 0 &&
    indices <= 0xffff_ffff && indices <= budget.indices))
    return refuseGeometry("construction", "Form index count exceeds the available capacity.", {
      path: "$input.indices", value: indices,
      expected: `At most ${Math.min(budget.indices, 0xffff_ffff)} indices.`,
    });
  return null;
}
