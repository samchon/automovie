import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";
import { AutoMovieCoreArchitecture } from "../../../architecture/AutoMovieCoreArchitecture";
import { builtConnectorOperationTestRuns as runs } from "../engine/builtConnectorOperationTestRuns";

/** The violation paths one mutation of the moving work produces. */
export function builtConnectorOperationTestRefusalPaths(
  mutate: (value: IAutoMovieBuiltEnvironment) => void,
): string[] {
  const value = runs();
  mutate(value);
  const validation = AutoMovieCoreArchitecture.validateBuiltEnvironment({
    environment: value,
  });
  return validation.success === true
    ? []
    : validation.errors.map((violation) => violation.path);
}
