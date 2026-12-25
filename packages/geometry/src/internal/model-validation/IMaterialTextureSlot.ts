import type { IAutoMovieTextureReference } from "@automovie/interface";

/**
 * Represent one material image binding with its material-relative path,
 * required decoding and canonical texture reference.
 *
 * One row joins slot enumeration to binding/asset/scale consumers. Slot
 * enumeration is where the slot is known, so it normalizes a bare asset id
 * there once; consumers read {@link reference} and never decode the
 * string-or-reference union again.
 */
export interface IMaterialTextureSlot {
  /**
   * Path under the material, such as `.normalTexture` or
   * `.overlays[1].baseColorTexture`.
   */
  path: string;

  /**
   * The binding as a canonical reference. A bare asset id becomes UV set 0 in
   * the slot's {@link colorSpace}; a structured binding is the material's own
   * reference object, unchanged, so its declared color space may still differ
   * from the slot's requirement for validation to report.
   */
  reference: IAutoMovieTextureReference;

  /**
   * The decoding the slot requires. Base colour and emissive are radiometric
   * colours stored in sRGB, and data maps are measurements that must not be
   * gamma decoded.
   */
  colorSpace: "srgb" | "linear";
}
