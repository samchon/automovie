import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { rowEquineIcelandicProfile } from "./rowEquineIcelandicProfile";

/**
 * The flying end of measured pace. Model the near-synchronous lateral pairs
 * as coincident.
 */
export const EQUINE_ICELANDIC_PROFILE_DATA_PACE: AutoMovieArchetypeQuadrupedGait.IGait = {
  bob: EQUINE_GAIT_TABLE.gaits.trot!.bob,
  nod: EQUINE_GAIT_TABLE.gaits.trot!.nod,
  fold: EQUINE_GAIT_TABLE.gaits.trot!.fold,
  lift: EQUINE_GAIT_TABLE.gaits.trot!.lift,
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
