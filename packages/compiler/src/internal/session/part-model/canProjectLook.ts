import {
  AutoMovieGeometryValidationDiagnosticsOperations,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * Keep a questionable finish together so Geometry checks the effective values
 * after applying coats. The same decision must exclude it from the later overlay.
 */
export function canProjectLook(
  look: Pick<IAutoMoviePartLeaf["element"], "baseColor" | "opacity" | "roughness" | "emissive" | "metallic" | "substance">,
  layers?: IAutoMoviePartLeaf["layers"],
): boolean {
  if (look.baseColor !== undefined) {
    // Unbound expressions and rejected colours must reach the original
    // assembly with their authored paths and effective layer overrides.
    if (look.baseColor === null) return false;
    const { r, g, b, a, hex } = look.baseColor;
    if (typeof r !== "number" || typeof g !== "number" || typeof b !== "number" ||
        (a !== null && typeof a !== "number")) return false;
    const collector = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryValidationDiagnosticsOperations.validateColor(
      { r, g, b, a, hex }, "baseColor", collector,
    );
    if (collector.items.length) return false;
  }
  return projectable(look) &&
    factor(look.metallic ?? look.substance?.appearance?.metallic) &&
    // Geometry must resolve an outstanding choice before a coat can
    // replace the base colour. The overlay only receives selected rows.
    (layers === undefined || layers.every((layer) => layer.when === undefined && projectable(layer)));

  function projectable(
    { opacity, roughness, emissive }: Pick<typeof look, "opacity" | "roughness" | "emissive">,
  ): boolean {
    return factor(opacity) && factor(roughness) &&
      (emissive === undefined || (
        factor(emissive.r) && factor(emissive.g) && factor(emissive.b) &&
        (emissive.a === null || factor(emissive.a))
      ));
  }

  function factor(value: unknown): boolean {
    return value === undefined || (typeof value === "number" && value >= 0 && value <= 1);
  }
}
