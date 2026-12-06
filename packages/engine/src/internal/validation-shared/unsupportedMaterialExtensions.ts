import { SUPPORTED_MATERIAL_EXTENSIONS } from "../model-validation/SUPPORTED_MATERIAL_EXTENSIONS";
import { isMaterialExtension } from "../model-validation/isMaterialExtension";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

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
          isMaterialExtension(name) && !SUPPORTED_MATERIAL_EXTENSIONS.has(name),
      ),
    ),
  ].sort(compareCodeUnits);
}
