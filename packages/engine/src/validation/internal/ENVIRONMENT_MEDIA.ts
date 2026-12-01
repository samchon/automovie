import type { AutoMovieTextureMediaType } from "@automovie/interface";

/*
 * Media types a scene environment may bind.
 */
export const ENVIRONMENT_MEDIA: ReadonlySet<AutoMovieTextureMediaType> = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/vnd.radiance",
]);
