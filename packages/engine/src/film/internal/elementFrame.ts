import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieTransform,
} from "@automovie/interface";

import { builtElementRestMatrices } from "../../internal/built-element-transforms/builtElementRestMatrices";
import { transformOf } from "./transformOf";

/*
 * One element's rest-pose world transform, or `null` when it cannot be placed.
 */
export function elementFrame(
  environment: IAutoMovieBuiltEnvironment,
  id: string,
): IAutoMovieTransform | null {
  const matrix: number[] | null = builtElementRestMatrices(environment)(id);
  return matrix === null ? null : transformOf(matrix);
}
