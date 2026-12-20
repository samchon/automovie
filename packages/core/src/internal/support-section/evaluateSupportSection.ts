import { AutoMovieGeometrySupportSectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieEvaluateSupportSection,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

const createSupportSectionQuery = AutoMovieGeometrySupportSectionOperations.createSupportSectionQuery;

export function evaluateSupportSection(
  input: IAutoMovieEvaluateSupportSection.IInput,
): IAutoMovieResult<IAutoMovieEvaluateSupportSection.IResult, IAutoMovieGeometryError, null> {
  return createSupportSectionQuery(input)(input.offsets);
}
