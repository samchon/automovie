import type { IAutoMovieMaterial } from "@automovie/interface";

/** Resolve implicit coverage for both material validation and delivery. */
export function renderAlphaMode(
  material: Pick<IAutoMovieMaterial, "alphaMode" | "opacity">,
): NonNullable<IAutoMovieMaterial["alphaMode"]> {
  return material.alphaMode ?? (material.opacity < 1 ? "blend" : "opaque");
}
