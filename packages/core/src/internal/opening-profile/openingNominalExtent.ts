import type {
  IAutoMovieBuiltOpening,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieOpeningNominalExtent,
} from "@automovie/interface";

import { elementOf } from "../drawing-design/elementOf";
import { readOpeningNominalExtent } from "./readOpeningNominalExtent";

export function openingNominalExtent(
  design: IAutoMovieDrawingDesignIndex,
  opening: IAutoMovieBuiltOpening,
): IAutoMovieOpeningNominalExtent.IResult {
  return readOpeningNominalExtent(design, opening, () =>
    opening.fill === null ? undefined : elementOf(design, opening.fill),
  );
}
