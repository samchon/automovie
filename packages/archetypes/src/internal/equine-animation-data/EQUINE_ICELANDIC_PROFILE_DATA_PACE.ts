import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

import { rowEquineIcelandicProfile } from "./rowEquineIcelandicProfile";

/**
 * The flying end of measured pace. Model the near-synchronous lateral pairs
 * as coincident.
 */
export const EQUINE_ICELANDIC_PROFILE_DATA_PACE: AutoMovieArchetypeQuadrupedGait.IGait = {
  bob: AutoMovieArchetypeEquineGait.TABLE.gaits.trot!.bob,
  nod: AutoMovieArchetypeEquineGait.TABLE.gaits.trot!.nod,
  fold: AutoMovieArchetypeEquineGait.TABLE.gaits.trot!.fold,
  lift: AutoMovieArchetypeEquineGait.TABLE.gaits.trot!.lift,
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0, rightHind: 0.5 },
  rows: [
    rowEquineIcelandicProfile(7, 444, 25, 138, 148),
    rowEquineIcelandicProfile(7.5, 431, 29, 132, 147),
    rowEquineIcelandicProfile(8, 426, 25, 125, 138),
    rowEquineIcelandicProfile(8.5, 427, 23, 128, 131),
    rowEquineIcelandicProfile(9, 399, 16, 126, 122),
    rowEquineIcelandicProfile(9.5, 400, 14, 114, 121),
    rowEquineIcelandicProfile(10, 389, 8, 113, 125),
    rowEquineIcelandicProfile(10.5, 386, 21, 110, 117),
  ],
};
