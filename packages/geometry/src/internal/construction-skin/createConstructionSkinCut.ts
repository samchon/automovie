import type {
  IAutoMovieConstructionSkinCut,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareConstructionSkinCut } from "./prepareConstructionSkinCut";

export function createConstructionSkinCut(
  input: IAutoMovieConstructionSkinCut.IInput,
): IAutoMovieResult<
  IAutoMovieConstructionSkinCut.ICut,
  IAutoMovieGeometryError,
  null
> {
  const prepared = prepareConstructionSkinCut(input);
  return prepared.success
    ? { ...prepared, value: prepared.value.cut }
    : prepared;
}
