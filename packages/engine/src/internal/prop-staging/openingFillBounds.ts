import {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieModel,
  IAutoMoviePropBox,
} from "@automovie/interface";

import { AutoMovieEngineBuiltEnvironment } from "../../architecture/AutoMovieEngineBuiltEnvironment";
import { resolveBuiltElementRestMatrices } from "../built-element-transforms/resolveBuiltElementRestMatrices";
import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";

/**
 * Rest-pose world bounds of the element filling an opening, or `null` when the
 * opening is an open cut, its fill draws no model held by the record, or the
 * fill's parent chain is missing or cyclic. First declarations win for
 * duplicate ids, as validation refuses the duplicate on its own path.
 */
export function openingFillBounds(
  environment: IAutoMovieBuiltEnvironment,
  id: string,
): IAutoMoviePropBox | null {
  const opening: IAutoMovieBuiltOpening | undefined = environment.openings.find(
    (candidate: IAutoMovieBuiltOpening): boolean => candidate.id === id,
  );
  const fill: string | null = opening?.fill ?? null;
  if (fill === null) return null;
  const element: IAutoMovieBuiltElement | undefined = environment.elements.find(
    (candidate: IAutoMovieBuiltElement): boolean => candidate.id === fill,
  );
  const model: IAutoMovieModel | undefined =
    element === undefined || element.model === null
      ? undefined
      : environment.models.find(
          (candidate: IAutoMovieModel): boolean =>
            candidate.id === element.model,
        );
  if (model === undefined) return null;
  const matrix: number[] | null = resolveBuiltElementRestMatrices(environment, [fill])[0] ?? null;
  return matrix === null
    ? null
    : AutoMovieEngineFraming.unionSubjectBoxes(
        AutoMovieEngineBuiltEnvironment.placedPartBoxes(model, matrix),
      );
}
