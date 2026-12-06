import type {
  IAutoMovieInstanceSetDesign,
  IAutoMovieInstanceVariation,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { ordered } from "./ordered";
import { VALIDATE_BUILT_POPULATION_AXES } from "./VALIDATE_BUILT_POPULATION_AXES";
import { validateBuiltPopulationPositive } from "./validateBuiltPopulationPositive";

export function validateVariation(
  variation: IAutoMovieInstanceSetDesign["variation"],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  validateBuiltPopulationPositive(
    variation.scale.min,
    `${path}.scale.min`,
    "population minimum scale",
    collector,
  );
  validateBuiltPopulationPositive(
    variation.scale.max,
    `${path}.scale.max`,
    "population maximum scale",
    collector,
  );
  ordered(
    variation.scale.min,
    variation.scale.max,
    `${path}.scale`,
    "population scale range",
    collector,
  );
  const scale3: IAutoMovieInstanceSetDesign["variation"]["scale3"] =
    variation.scale3;
  if (scale3 !== undefined)
    for (const axis of VALIDATE_BUILT_POPULATION_AXES) {
      validateBuiltPopulationPositive(
        scale3.min[axis],
        `${path}.scale3.min.${axis}`,
        `population minimum ${axis} scale`,
        collector,
      );
      validateBuiltPopulationPositive(
        scale3.max[axis],
        `${path}.scale3.max.${axis}`,
        `population maximum ${axis} scale`,
        collector,
      );
      ordered(
        scale3.min[axis],
        scale3.max[axis],
        `${path}.scale3.${axis}`,
        `population ${axis} scale range`,
        collector,
      );
    }
  const rotation: IAutoMovieInstanceSetDesign["variation"]["rotationDeg"] =
    variation.rotationDeg;
  if (rotation !== undefined)
    for (const axis of VALIDATE_BUILT_POPULATION_AXES) {
      const range: IAutoMovieInstanceVariation.IRotationDeg[(typeof VALIDATE_BUILT_POPULATION_AXES)[number]] =
        rotation[axis];
      ordered(
        range.min,
        range.max,
        `${path}.rotationDeg.${axis}`,
        `population ${axis} rotation range`,
        collector,
      );
    }
}
