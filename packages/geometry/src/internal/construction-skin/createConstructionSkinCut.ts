import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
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
