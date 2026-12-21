import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanBobRoot } from "./IHumanBobRoot";

/**
 * Give one root its side of a midline parting and the bearing it is combed to.
 *
 * Ported from `compute_scalp_banding` and the exit bearing of
 * `generate_length_locked_combed_guides` in CharBaby's
 * src/charbaby/hair/length_matrix_comb.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors) with the hair tucked behind both ears, the source's
 * default, and the parting on the midline.
 *
 * @param offset Leftward, backward and upward offset from the scalp's centre.
 */
export function readHumanBobRoot(offset: AutoMovieVector3Tuple): IHumanBobRoot {
  const [left, back, up]: AutoMovieVector3Tuple = offset;
  const away: number = Math.max(1e-6, Math.hypot(left, back, up));
  const polar: number = Math.acos(Math.min(1, Math.max(-1, up / away))) / DEGREE;
  const bearing: number = Math.atan2(left, -back) / DEGREE;
  // Deterministically interleave roots within ±11 mm of the midline across the
  // parting using a per-root hash (no sine zero-crossing dead zones) so cards
  // bridge x = 0 continuously while keeping strict side separation beyond 11 mm.
  const hash: number = Math.sin(1370 * back + 2741 * left) * 43758.5453;
  const seamShift: number = 0.011 * (2 * (hash - Math.floor(hash)) - 1);
  const side: -1 | 1 = left + seamShift >= 0 ? 1 : -1;
  const turn: number = Math.abs(bearing);
  const front: number = Math.max(0, (76 - turn) / 76);
  const target: number = 74 + 30 + 12 * front * (1 - 0.35 * polar / 90);
  const exit: number = turn < 108 && side * bearing < target
    ? side * (target * front + Math.max(turn, 72 + 18) * (1 - front))
    : bearing;
  return {
    offset,
    polar,
    bearing,
    side,
    layer: Math.min(1, Math.max(0, 1 - (polar - 12) / 96)),
    exit: exit > 180 ? exit - 360 : exit < -180 ? exit + 360 : exit,
  };
}

const DEGREE: number = Math.PI / 180;
