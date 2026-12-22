import type { IOwnSlot } from "./IOwnSlot";

/**
 * Own-slot order: base color, metallic-roughness, normal, detail normal,
 * occlusion, emissive, thickness, then specular intensity.
 */
export const OWN_SLOTS: ReadonlyArray<IOwnSlot> = [
  { field: "baseColorTexture", colorSpace: "srgb" },
  { field: "metallicRoughnessTexture", colorSpace: "linear" },
  { field: "normalTexture", colorSpace: "linear" },
  { field: "detailNormalTexture", colorSpace: "linear" },
  { field: "occlusionTexture", colorSpace: "linear" },
  { field: "emissiveTexture", colorSpace: "srgb" },
  { field: "thicknessTexture", colorSpace: "linear" },
  { field: "specularIntensityTexture", colorSpace: "linear" },
];
