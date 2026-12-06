import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltPopulation,
  IAutoMovieConstraintViolation,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectContribution,
  IAutoMovieValidation,
} from "@automovie/interface";
import {
  environmentWorldMatrices,
} from "../built-operation/environmentWorldMatrices";
import { decompose } from "../matrix/matrix4/decompose";
import { normalize } from "../rotation/quaternion/normalize";
import type {
  ILowerBuiltEnvironmentWorld,
} from "./ILowerBuiltEnvironmentWorld";
import { stageSpaces } from "./stageSpaces";
import { validateBuiltEnvironment } from "../built-environment-validation/validateBuiltEnvironment";

export function lowerBuiltEnvironment(
  environment: IAutoMovieBuiltEnvironment,
): IAutoMovieSubjectContribution {
  const validated: IAutoMovieValidation = validateBuiltEnvironment(
    {
      environment,
    },
  );
  if (validated.success === false) {
    const first: IAutoMovieConstraintViolation = validated.violations[0]!;
    throw new Error(
      `built environment "${environment.id}" is invalid at ${first.path}: ${first.expected}`,
    );
  }

  const matrices: number[][] =
    environmentWorldMatrices(environment);
  const populations: IAutoMovieBuiltPopulation[] =
    environment.populations ?? [];
  return {
    models: environment.models,
    set: environment.elements.flatMap(
      (
        element: IAutoMovieBuiltElement,
        place: number,
      ): IAutoMovieStageSetPiece[] => {
        if (element.model === null) return [];
        const world: ILowerBuiltEnvironmentWorld =
          decompose(matrices[place]!);
        return [
          {
            node: `${environment.id}/${element.id}`,
            model: element.model,
            position: world.position,
            rotation: normalize(world.rotation),
            scale: world.scale,
          },
        ];
      },
    ),
    spaces: stageSpaces(environment),
    builtEnvironments: [environment],
    ...(populations.length === 0
      ? {}
      : {
          instanceSets: populations.map(
            (
              population: IAutoMovieBuiltPopulation,
            ): IAutoMovieBuiltPopulation["set"] => population.set,
          ),
        }),
  };
}
