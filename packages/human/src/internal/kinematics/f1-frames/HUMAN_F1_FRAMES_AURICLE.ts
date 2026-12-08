import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The auricle's plane normal, from the least-squares plane `z = 26.36 - 0.651 x + 0.041 y` of the auricle read by
 * `FamilyConicScan.ts helix 79 7 ridges` (recorded on `AutoMovieHumanF1Joints.antihelix`): `(0.651, -0.041, 1)`, pointing out (+Z).
 */
export const HUMAN_F1_FRAMES_AURICLE: AutoMovieVector3Tuple = [
  0.651, -0.041, 1,
];
