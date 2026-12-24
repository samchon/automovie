export interface IOwnSlot {
  field:
    | "baseColorTexture"
    | "metallicRoughnessTexture"
    | "normalTexture"
    | "detailNormalTexture"
    | "occlusionTexture"
    | "emissiveTexture"
    | "thicknessTexture"
    | "specularIntensityTexture";
  colorSpace: "srgb" | "linear";
}
