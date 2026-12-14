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

export function environmentPartBoxes(
  environment: IAutoMovieBuiltEnvironment,
): (IAutoMovieSubjectBox[] | undefined)[] {
  const matrices: number[][] = environmentWorldMatrices(environment);
  return environment.elements.map(
    (
      element: IAutoMovieBuiltElement,
      place: number,
    ): IAutoMovieSubjectBox[] | undefined => {
      if (element.model === null) return undefined;
      const modelId: string = element.model;
      return placedPartBoxes(
        environment.models.find(
          (model: IAutoMovieModel): boolean => model.id === modelId,
        ),
        matrices[place]!,
      );
    },
  );
}
