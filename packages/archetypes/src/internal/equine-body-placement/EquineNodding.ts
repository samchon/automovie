import { HEAD } from "../equine-equipment/EquineHarness";

/*
 * Equid head-carried vocabulary: neck, head, bridle, optional ear plates, the
 * optional jaw, upper lip and nostrils, which nod with the neck.
 */
export const EquineNodding: readonly string[] = [
  "neck",
  ...HEAD,
  "leftEar",
  "rightEar",
  "jaw",
  "lip",
  "leftNostril",
  "rightNostril",
];
