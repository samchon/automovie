import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieTransform,
} from "@automovie/interface";

import { resolveBuiltElementRestMatrices } from "../built-element-transforms/resolveBuiltElementRestMatrices";
import { transformOf } from "./transformOf";

/**
 * One element's rest-pose world transform, or `null` when it cannot be placed.
 */
export function elementFrame(
  environment: IAutoMovieBuiltEnvironment,
  id: string,
): IAutoMovieTransform | null {
  const matrix: number[] | null = resolveBuiltElementRestMatrices(environment, [id])[0] ??
    null;
  return matrix === null ? null : transformOf(matrix);
}
