import type { AutoMovieHumanLimb, IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HUMAN_WEAPON_ENDS } from "./HUMAN_WEAPON_ENDS";

/*
 * The endpoint reader of a striking limb, prepared once by the plan whose
 * chain reads that limb at every second it scans, and passed to `arm` or
 * `leg`.
 * Parameter body: The performer's body.
 * Parameter limb: The striking limb.
 * Returns: The reader of the limb's three joint frames on a posed body.
 */
export function humanWeaponFrames(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): IHumanPoseBones {
  return preparePoseBones(body, HUMAN_WEAPON_ENDS[limb]);
}
