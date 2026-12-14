import { IAutoMovieBuiltEnvironment } from "@automovie/interface";
import { AutoMovieCoreArchitecture } from "../../../architecture/AutoMovieCoreArchitecture";
import { builtEnvironmentTestBuilding as building } from "./builtEnvironmentTestBuilding";

/**
 * The exact violation paths one mutation produces, so a refusal is pinned to
 * the field the author wrote rather than to "something failed".
 */
export function builtEnvironmentTestRefusalPaths(
  mutate: (value: IAutoMovieBuiltEnvironment) => void,
): string[] {
  const value = building();
  mutate(value);
  const validation = AutoMovieCoreArchitecture.validateBuiltEnvironment({
    environment: value,
  });
  return validation.success === true
    ? []
    : validation.errors.map((violation) => violation.path);
}
