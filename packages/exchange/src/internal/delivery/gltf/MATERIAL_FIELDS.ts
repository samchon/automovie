import type {
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
  IAutoMovieRenderStyleBands,
  IAutoMovieRenderStyleIllustration,
  IAutoMovieRenderStyleInk,
} from "@automovie/interface";

import type { ExportFieldRules } from "../admission/ExportFieldRules";

/**
 * Losses of a material whatever the recipient supports.
 *
 * `null` stands for a member that glTF holds in its core or in an extension, and for
 * the strength of a member that this table reports. `prepareGltfMaterial` reports the
 * extensions that a recipient lacks.
 *
 * @reference glTF 2.0, section 5.19 "Material", https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#reference-material
 */
export const MATERIAL_FIELDS: ExportFieldRules<IAutoMovieMaterial> = {
  id: null,
  name: null,
  baseColor: null,
  metallic: null,
  roughness: null,
  illustration: {
    feature: "material",
    reason: "glTF has no illustrated surface operations. The physical material is written.",
    path: ["illustration"],
    neutral: (value: IAutoMovieRenderStyleIllustration): boolean => value.detail === undefined && value.matcap === undefined &&
      value.palette === undefined && value.levels === undefined &&
      !value.hatch?.coverage && !value.dots?.coverage,
  },
  bands: {
    feature: "material",
    reason: "glTF holds the physical material without its cartoon shading.",
    path: ["bands"],
    neutral: (bands: IAutoMovieRenderStyleBands): boolean =>
      Object.values(bands).every((value): boolean => value === undefined),
  },
  emissive: null,
  ink: {
    feature: "material",
    reason: "glTF holds the physical material without its cartoon outlines.",
    path: ["ink"],
    neutral: (ink: IAutoMovieRenderStyleInk): boolean =>
      Object.values(ink).every((value): boolean => value === undefined),
  },
  opacity: null,
  baseColorTexture: null,
  metallicRoughnessTexture: null,
  normalTexture: null,
  normalScale: null,
  occlusionTexture: null,
  occlusionStrength: null,
  emissiveTexture: null,
  doubleSided: null,
  decal: {
    feature: "material",
    reason: "glTF has no depth offset, so a marking may flicker on its surface.",
    path: ["decal"],
    neutral: (value: boolean): boolean => !value,
  },
  alphaMode: null,
  alphaCutoff: null,
  transmission: null,
  ior: null,
  thickness: null,
  volumeAttenuation: null,
  thicknessTexture: null,
  clearcoat: null,
  // It is the roughness of the coat, and the coat says whether there is one.
  clearcoatRoughness: null,
  anisotropy: null,
  fibre: {
    feature: "material",
    reason: "glTF has no light through a fibre. The stretched highlight is written.",
    path: ["fibre"],
    neutral: (): boolean => false,
  },
  sheen: null,
  specularIntensity: null,
  specularIntensityTexture: null,
  subsurfaceRadius: {
    feature: "material",
    reason: "glTF has no scattering below the surface.",
    path: ["subsurfaceRadius"],
    neutral: ({ r, g, b }: IAutoMovieMaterial.ISubsurfaceRadius): boolean =>
      Math.max(r, g, b) === 0,
  },
  detailNormalTexture: {
    feature: "material",
    reason: "glTF has one normal map for a material.",
    path: ["detailNormalTexture"],
    neutral: (): boolean => false,
  },
  detailNormalScale: null,
  overlays: {
    feature: "material",
    reason: "glTF has no layers over a surface.",
    path: ["overlays"],
    neutral: (layers: readonly IAutoMovieMaterialOverlay[]): boolean =>
      layers.length === 0,
  },
  procedural: {
    feature: "material",
    reason: "glTF has no computed texture. The uniform color and roughness are written.",
    path: ["procedural"],
    neutral: (): boolean => false,
  },
  wear: {
    feature: "material",
    reason: "glTF has no wear by the distance to an edge.",
    path: ["wear"],
    neutral: (): boolean => false,
  },
  reflection: {
    feature: "material",
    reason: "glTF has no planar mirror reflection pass. The physical material is written.",
    path: ["reflection"],
    neutral: (value: IAutoMovieMaterial.IReflection): boolean =>
      value.reflectance <= 0,
  },
};
