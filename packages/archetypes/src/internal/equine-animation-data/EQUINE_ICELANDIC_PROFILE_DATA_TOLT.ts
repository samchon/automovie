import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

import { rowEquineIcelandicProfile } from "./rowEquineIcelandicProfile";

/**
 * The authored even four beat sequence, continuing support across successive
 * steps.
 */
export const EQUINE_ICELANDIC_PROFILE_DATA_TOLT: AutoMovieArchetypeQuadrupedGait.IGait = {
  ...AutoMovieArchetypeEquineGait.TABLE.gaits.walk!,
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  rows: [
    rowEquineIcelandicProfile(1.5, 659, 85, 295, 326),
    rowEquineIcelandicProfile(2, 587, 71, 262, 285),
    rowEquineIcelandicProfile(2.5, 583, 74, 264, 317),
    rowEquineIcelandicProfile(3, 571, 48, 254, 285),
    rowEquineIcelandicProfile(3.5, 538, 32, 225, 253),
    rowEquineIcelandicProfile(4, 524, 28, 210, 229),
    rowEquineIcelandicProfile(4.5, 501, 28, 194, 207),
    rowEquineIcelandicProfile(5, 486, 21, 184, 194),
    rowEquineIcelandicProfile(5.5, 479, 24, 168, 186),
    rowEquineIcelandicProfile(6, 468, 18, 157, 181),
    rowEquineIcelandicProfile(6.5, 449, 24, 138, 158),
    rowEquineIcelandicProfile(7.5, 422, 10, 119, 139),
  ],
};
