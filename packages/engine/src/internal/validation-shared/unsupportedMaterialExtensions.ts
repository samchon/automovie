import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { AutoMovieEngineModelValidation } from "../../validation/AutoMovieEngineModelValidation";
import { AutoMovieEngineSupportedMaterialExtensions } from "../../validation/AutoMovieEngineSupportedMaterialExtensions";

/**
 * Select material/texture-category names absent from
 * AutoMovieEngineSupportedMaterialExtensions, deduplicate and sort by code
 * units.
 */
export function unsupportedMaterialExtensions(
  extensions: readonly string[],
): string[] {
  return [
    ...new Set(
      extensions.filter(
        (name: string): boolean =>
          AutoMovieEngineModelValidation.isAutoMovieMaterialExtension(name) &&
          !AutoMovieEngineSupportedMaterialExtensions.has(name),
      ),
    ),
  ].sort(AutoMovieEngineText.compareCodeUnits);
}
