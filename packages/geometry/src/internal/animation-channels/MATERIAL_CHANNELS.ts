import type { IAutoMovieMaterial } from "@automovie/interface";

import { CHANNEL_BOUNDS } from "./CHANNEL_BOUNDS";
import { CHANNEL_VALUES } from "./CHANNEL_VALUES";
import type { ChannelFields } from "./ChannelFields";
import { heldChannel } from "./heldChannel";
import { numberChannel } from "./numberChannel";

/** What of a material changes while it plays. */
export const MATERIAL_CHANNELS: ChannelFields<IAutoMovieMaterial> = {
  id: CHANNEL_VALUES.id,
  name: CHANNEL_VALUES.id,
  baseColor: CHANNEL_VALUES.color,
  metallic: numberChannel("", CHANNEL_BOUNDS.share),
  roughness: numberChannel("", CHANNEL_BOUNDS.share),
  illustration: heldChannel("a cartoon surface prepared before playback"),
  bands: heldChannel("a cartoon style bound before playback"),
  ink: heldChannel("a cartoon line style bound before playback"),
  emissive: { ...CHANNEL_VALUES.color, bounds: CHANNEL_BOUNDS.fromZero },
  opacity: numberChannel("", CHANNEL_BOUNDS.share),
  baseColorTexture: CHANNEL_VALUES.picture,
  metallicRoughnessTexture: CHANNEL_VALUES.picture,
  normalTexture: CHANNEL_VALUES.picture,
  normalScale: numberChannel("", CHANNEL_BOUNDS.any),
  occlusionTexture: CHANNEL_VALUES.picture,
  occlusionStrength: numberChannel("", CHANNEL_BOUNDS.share),
  emissiveTexture: CHANNEL_VALUES.picture,
  doubleSided: CHANNEL_VALUES.flag,
  decal: CHANNEL_VALUES.flag,
  alphaMode: heldChannel("a kind"),
  alphaCutoff: numberChannel("", CHANNEL_BOUNDS.share),
  transmission: numberChannel("", CHANNEL_BOUNDS.share),
  ior: numberChannel("", { min: 1, max: Infinity, inclusiveMin: true }),
  thickness: numberChannel("m", CHANNEL_BOUNDS.fromZero),
  volumeAttenuation: {
    type: "record",
    fields: {
      color: CHANNEL_VALUES.color,
      distance: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
    },
  },
  thicknessTexture: CHANNEL_VALUES.picture,
  clearcoat: numberChannel("", CHANNEL_BOUNDS.share),
  clearcoatRoughness: numberChannel("", CHANNEL_BOUNDS.share),
  anisotropy: {
    type: "record",
    fields: {
      strength: numberChannel("", CHANNEL_BOUNDS.share),
      rotationDeg: numberChannel("degrees", CHANNEL_BOUNDS.any),
      texture: CHANNEL_VALUES.picture,
    },
  },
  fibre: {
    type: "record",
    fields: {
      spreadAlongDeg: numberChannel("degrees", CHANNEL_BOUNDS.aboveZero),
      tiltDeg: numberChannel("degrees", CHANNEL_BOUNDS.any),
    },
  },
  sheen: {
    type: "record",
    fields: {
      color: CHANNEL_VALUES.color,
      roughness: numberChannel("", CHANNEL_BOUNDS.share),
    },
  },
  specularIntensity: numberChannel("", CHANNEL_BOUNDS.share),
  specularIntensityTexture: CHANNEL_VALUES.picture,
  subsurfaceRadius: {
    type: "record",
    fields: {
      r: numberChannel("m", CHANNEL_BOUNDS.fromZero),
      g: numberChannel("m", CHANNEL_BOUNDS.fromZero),
      b: numberChannel("m", CHANNEL_BOUNDS.fromZero),
    },
  },
  detailNormalTexture: CHANNEL_VALUES.picture,
  detailNormalScale: numberChannel("", CHANNEL_BOUNDS.fromZero),
  overlays: heldChannel("a stack of pictures"),
  procedural: heldChannel("a pattern that is made before it plays"),
  wear: heldChannel("a pattern that is made before it plays"),
  reflection: {
    type: "record",
    fields: {
      reflectance: numberChannel("", CHANNEL_BOUNDS.share),
      maxRoughness: numberChannel("", CHANNEL_BOUNDS.share),
      fresnel: CHANNEL_VALUES.flag,
    },
  },
};
