import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { prepareConstructionSkinCut } from "./prepareConstructionSkinCut";
import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";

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
