import { HUMAN_SHADE_REFLECTANCE } from "./HUMAN_SHADE_REFLECTANCE";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { pigmentHumanLips } from "./pigmentHumanLips";
import { spreadHumanSkinMask } from "./spreadHumanSkinMask";
import { weighHumanSkinFlush } from "./weighHumanSkinFlush";
import { weighHumanSkinShade } from "./weighHumanSkinShade";
import { weighHumanSkinTan } from "./weighHumanSkinTan";

/**
 * Every region of the skin as data. A new region, such as an elbow or an areola, is a new row.
 *
 * Factors multiply the pigments of the person, so zero melanin stays zero and the eumelanin
 * share is kept.
 *
 * - `lip`, the vermilion, whose pigments change with those of the skin.
 * - `palm`, the glabrous skin of palms and soles: melanin times 0.2. ESTIMATE from the
 *   roughly fivefold lower melanocyte density of palmoplantar skin, assuming that melanin
 *   scales with that density.
 * - `flush`, the cheeks, nose and ears at their reddest. ESTIMATE, so that the face stands
 *   above the arm by about the measured redness of `weighHumanFaceTone`.
 * - `tan`, a patch of the uneven skin with the most melanin. ESTIMATE.
 * - `shade`, the skin under the eye. Enough blood to darken it as measured would redden it
 *   several times too much, so the colour itself is scaled.
 * - `nail`, the bed seen through the plate, without a pigmented epidermis. ESTIMATE.
 * - `edge`, the free edge of a nail. It has no bed behind it, and the blood of the fingertip
 *   shows weakly through a short one. ESTIMATE.
 *
 * @reference Yamaguchi et al. 2004, J. Cell Biol. 165(2):275-285, the density of melanocytes
 */
export const HUMAN_SKIN_REGIONS: readonly IHumanSkinRegion[] = [
  {
    name: "lip",
    pigment: pigmentHumanLips,
    layer: 2,
    hides: true,
    clear: true,
    imaged: null,
    weigh: ({ parts, positions }: IHumanSkinSurface): Float32Array =>
      spreadHumanSkinMask(parts.lip, positions.length / 3),
  },
  {
    name: "palm",
    pigment: { melanin: 0.2, haemoglobin: 1 },
    layer: 1,
    hides: true,
    clear: true,
    weigh: ({ parts, positions }: IHumanSkinSurface): Float32Array =>
      spreadHumanSkinMask(parts.palm, positions.length / 3),
  },
  {
    name: "flush",
    pigment: { melanin: 1, haemoglobin: 1.8 },
    control: "flush",
    layer: 1,
    hides: false,
    weigh: weighHumanSkinFlush,
  },
  {
    name: "tan",
    pigment: { melanin: 1.4, haemoglobin: 1 },
    layer: 0,
    hides: false,
    weigh: weighHumanSkinTan,
  },
  {
    name: "shade",
    pigment: { melanin: 1, haemoglobin: 1 },
    reflectance: HUMAN_SHADE_REFLECTANCE,
    control: "eyeShade",
    layer: 1,
    hides: false,
    weigh: weighHumanSkinShade,
  },
  {
    name: "nail",
    pigment: { melanin: 0.15, haemoglobin: 1.5 },
    layer: 3,
    hides: true,
    clear: true,
    imaged: "edge",
    weigh: ({ parts, positions }: IHumanSkinSurface): Float32Array =>
      spreadHumanSkinMask(parts.nail, positions.length / 3),
  },
  {
    name: "edge",
    pigment: { melanin: 0.1, haemoglobin: 0.3 },
    layer: 3,
    hides: true,
    clear: true,
    weigh: ({ parts, positions }: IHumanSkinSurface): Float32Array =>
      spreadHumanSkinMask(parts.edge, positions.length / 3),
  },
];
