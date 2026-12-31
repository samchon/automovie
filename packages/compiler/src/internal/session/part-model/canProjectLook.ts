import {
  AutoMovieGeometryMath,
  AutoMovieGeometryValidationDiagnosticsOperations,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * Keep a questionable finish together so Geometry checks the effective values
 * after applying coats. The same decision must exclude it from the later overlay.
 */
export function canProjectLook(
  look: Pick<IAutoMoviePartLeaf["element"], "color" | "baseColor" | "opacity" | "roughness" | "emissive" | "metallic" | "substance">,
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
  if (!projectable(look) || !factor(look.metallic ?? look.substance?.appearance?.metallic))
    return false;
  if (!layers?.length) return true;
  // Keep unresolved choices and conflicting orders on the same path as
  // their diagnostics. Only layers known to survive can be overlaid.
  const targets = new Map<string, Set<number>>();
  for (const layer of layers) {
    if (layer.when !== undefined || !projectable(layer) ||
        typeof layer.order !== "number" || layer.order < 0 || layer.order === Infinity) return false;
    if (layer.type === "cover" && (typeof layer.thickness !== "number" ||
        layer.thickness <= 0 || layer.thickness === Infinity || !layer.substance.trim())) return false;
    if (layer.image) {
      const { scaleMeters, offsetMeters, rotationDeg, band } = layer.image;
      if (typeof scaleMeters !== "number" && (!Array.isArray(scaleMeters) ||
          scaleMeters.some((value) => typeof value !== "number"))) return false;
      if ((rotationDeg !== undefined && typeof rotationDeg !== "number") ||
          offsetMeters?.some((value) => typeof value !== "number") ||
          band?.some((value) => typeof value !== "number")) return false;
    }
    for (const target of layer.faces?.length ? layer.faces : ["*"]) {
      let orders = targets.get(target);
      if (!orders) targets.set(target, orders = new Set());
      if (orders.has(layer.order)) return false;
      orders.add(layer.order);
    }
  }
  return true;

  function projectable(
    { color, opacity, roughness, emissive }: Pick<typeof look, "color" | "opacity" | "roughness" | "emissive">,
  ): boolean {
    if (color !== undefined) {
      if (typeof color !== "string") return false;
      try {
        AutoMovieGeometryMath.srgbHexToLinearColor(color);
      } catch {
        return false;
      }
    }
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
