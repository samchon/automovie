import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

import { rowEquineIcelandicProfileData } from "./rowEquineIcelandicProfileData";

/**
 * The authored even four beat sequence, continuing support across successive
 * steps.
 */
export const EQUINE_ICELANDIC_PROFILE_DATA_TOLT: AutoMovieArchetypeQuadrupedGait.IGait = {
  ...AutoMovieArchetypeEquineGait.TABLE.gaits.walk!,
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  rows: [
    rowEquineIcelandicProfileData(1.5, 659, 85, 295, 326),
    rowEquineIcelandicProfileData(2, 587, 71, 262, 285),
    rowEquineIcelandicProfileData(2.5, 583, 74, 264, 317),
    rowEquineIcelandicProfileData(3, 571, 48, 254, 285),
    rowEquineIcelandicProfileData(3.5, 538, 32, 225, 253),
    rowEquineIcelandicProfileData(4, 524, 28, 210, 229),
    rowEquineIcelandicProfileData(4.5, 501, 28, 194, 207),
    rowEquineIcelandicProfileData(5, 486, 21, 184, 194),
    rowEquineIcelandicProfileData(5.5, 479, 24, 168, 186),
    rowEquineIcelandicProfileData(6, 468, 18, 157, 181),
    rowEquineIcelandicProfileData(6.5, 449, 24, 138, 158),
    rowEquineIcelandicProfileData(7.5, 422, 10, 119, 139),
  ],
};
