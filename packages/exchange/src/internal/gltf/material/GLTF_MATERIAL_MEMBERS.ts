/** Members that `decodeGltfMaterials` reads of each material extension it knows. */
export const GLTF_MATERIAL_MEMBERS: Readonly<Record<string, readonly string[]>> = {
  KHR_materials_anisotropy: [
    "anisotropyStrength",
    "anisotropyRotation",
    "anisotropyTexture",
  ],
  KHR_materials_clearcoat: ["clearcoatFactor", "clearcoatRoughnessFactor"],
  KHR_materials_emissive_strength: ["emissiveStrength"],
  KHR_materials_ior: ["ior"],
  KHR_materials_sheen: ["sheenColorFactor", "sheenRoughnessFactor"],
  KHR_materials_specular: ["specularFactor", "specularTexture"],
  KHR_materials_transmission: ["transmissionFactor"],
  KHR_materials_volume: [
    "thicknessFactor",
    "thicknessTexture",
    "attenuationDistance",
    "attenuationColor",
  ],
};
