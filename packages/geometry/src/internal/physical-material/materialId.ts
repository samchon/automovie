import type { AutoMovieModelMaterial } from "@automovie/interface";

/** The identifier that friction pairs and colliders name a material by. */
export function materialId(material: AutoMovieModelMaterial): string {
  return typeof material === "string" ? material : material.id;
}
