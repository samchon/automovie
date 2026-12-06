import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieModel,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import {
  environmentWorldMatrices,
} from "../built-operation/environmentWorldMatrices";
import { placedPartBoxes } from "./placedPartBoxes";

export function environmentElementPartBounds(
  environment: IAutoMovieBuiltEnvironment,
  elementId: string,
): IAutoMovieSubjectBox[] | null {
  const place: number = environment.elements.findIndex(
    (candidate: IAutoMovieBuiltElement): boolean => candidate.id === elementId,
  );
  const element: IAutoMovieBuiltElement | undefined =
    environment.elements[place];
  if (element === undefined || element.model === null) return null;
  const modelId: string = element.model;
  const model: IAutoMovieModel | undefined = environment.models.find(
    (candidate: IAutoMovieModel): boolean => candidate.id === modelId,
  );
  return placedPartBoxes(
    model,
    environmentWorldMatrices(environment)[place]!,
  );
}
