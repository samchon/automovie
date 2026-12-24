import type { IAutoMovieMaterial } from "@automovie/interface";

import type { ChannelFields } from "./ChannelFields";
import { ABOVE_ZERO, ANY, COLOR, FLAG, FROM_ZERO, ID, PICTURE, SHARE, held, number } from "./channelRows";

/** What of a material changes while it plays. */
export const MATERIAL_CHANNELS: ChannelFields<IAutoMovieMaterial> = {
  id: ID,
  name: ID,
  baseColor: COLOR,
  metallic: number("", SHARE),
  roughness: number("", SHARE),
  emissive: { ...COLOR, bounds: FROM_ZERO },
  opacity: number("", SHARE),
  baseColorTexture: PICTURE,
  metallicRoughnessTexture: PICTURE,
  normalTexture: PICTURE,
  normalScale: number("", ANY),
  occlusionTexture: PICTURE,
  occlusionStrength: number("", SHARE),
  emissiveTexture: PICTURE,
  doubleSided: FLAG,
  decal: FLAG,
  alphaMode: held("a kind"),
  alphaCutoff: number("", SHARE),
  transmission: number("", SHARE),
  ior: number("", { min: 1, max: Infinity, inclusiveMin: true }),
  thickness: number("m", FROM_ZERO),
  volumeAttenuation: { type: "record", fields: { color: COLOR, distance: number("m", ABOVE_ZERO) } },
  thicknessTexture: PICTURE,
  clearcoat: number("", SHARE),
  clearcoatRoughness: number("", SHARE),
  anisotropy: {
    type: "record",
    fields: { strength: number("", SHARE), rotationDeg: number("degrees", ANY), texture: PICTURE },
  },
  fibre: {
    type: "record",
    fields: { spreadAlongDeg: number("degrees", ABOVE_ZERO), tiltDeg: number("degrees", ANY) },
  },
  sheen: { type: "record", fields: { color: COLOR, roughness: number("", SHARE) } },
  specularIntensity: number("", SHARE),
  specularIntensityTexture: PICTURE,
  subsurfaceRadius: {
    type: "record",
    fields: { r: number("m", FROM_ZERO), g: number("m", FROM_ZERO), b: number("m", FROM_ZERO) },
  },
  detailNormalTexture: PICTURE,
  detailNormalScale: number("", FROM_ZERO),
  overlays: held("a stack of pictures"),
  procedural: held("a pattern that is made before it plays"),
  wear: held("a pattern that is made before it plays"),
};
