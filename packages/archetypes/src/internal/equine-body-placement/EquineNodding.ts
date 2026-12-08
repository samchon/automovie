import { EQUINE_HARNESS_HEAD } from "../equine-equipment/EQUINE_HARNESS_HEAD";

/**
 * Equid head-carried vocabulary: neck, head, bridle, optional ear plates, the
 * optional jaw, upper lip and nostrils, which nod with the neck.
 */
export const EquineNodding: readonly string[] = [
  "neck",
  ...EQUINE_HARNESS_HEAD,
  "leftEar",
  "rightEar",
  "jaw",
  "lip",
  "leftNostril",
  "rightNostril",
];
