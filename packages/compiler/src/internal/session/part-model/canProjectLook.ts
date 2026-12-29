import type { IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * Keep a questionable finish together so Geometry checks the effective values
 * after applying coats. The same decision must exclude it from the later overlay.
 */
export function canProjectLook(
  look: Pick<IAutoMoviePartLeaf["element"], "opacity" | "roughness" | "emissive" | "metallic" | "substance">,
  layers?: IAutoMoviePartLeaf["layers"],
): boolean {
  return projectable(look) &&
    factor(look.metallic ?? look.substance?.appearance?.metallic) &&
    (layers === undefined || layers.every(projectable));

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
