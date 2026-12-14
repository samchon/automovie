import type { AutoMovieTextureMediaType } from "@automovie/interface";

/**
 * Media types a material's PBR slot may bind.
 */
export const MATERIAL_MEDIA: ReadonlySet<AutoMovieTextureMediaType> = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);
