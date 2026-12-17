import type { IGltfImage } from "./IGltfImage";

/** Use an ASCII ordinal so no user-controlled path can enter the URI. */
export function gltfImageName(image: IGltfImage, index: number): string {
  return `image-${index}.${image.mimeType === "image/png" ? "png" : "jpg"}`;
}
