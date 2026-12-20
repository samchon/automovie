import type {
  IAutoMovieConstraintValidation,
  IAutoMovieValidateBuiltEnvironment,
} from "@automovie/interface";

import { validateBuiltEnvironment as validate } from "../internal/built-environment-validation/validateBuiltEnvironment";

/** Checks on the geometry and topology of authored buildings. */
export namespace AutoMovieGeometryArchitecture {
  /** Check the building and its operating states in declaration order. */
  export function validateBuiltEnvironment(
    props: IAutoMovieValidateBuiltEnvironment.IProps,
  ): IAutoMovieConstraintValidation {
    return validate(props);
  }
}
