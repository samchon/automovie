import type { IAutoMovieMotionLegged } from "@automovie/interface";
import { prepareLeggedPosture } from "../prepareLeggedPosture";

/**
 * Pose a four-legged entity through keyed stands and sits.
 *
 * Standing and sitting keep all four paw targets unless `planted` changes
 * them. A sit lowers the declared pelvis contact while keeping the
 * forelegs' roots in place on level ground. The hind knees rise over the
 * paw contacts. The cannon immediately above the paw follows its fitted
 * world attitude to guide the hock through the descent and rise. Links can
 * take authored turns at keys and a roll that tapers at each end of a shake
 * window. The plan fits contacts at the keys and reads prepared curves and
 * the leg's closed form at film seconds. Reads outside the keys hold their
 * end poses.
 *
 * Modeled on Cheetah-Software `c71c5a1`,
 * `user/MIT_Controller/FSM_States/FSM_State_RecoveryStand.cpp`, for keyed
 * postures. Packard and Alvarez's Canid Ethogram supplies the seated support.
 *
 * @param props The entity, its feet and the postures.
 * @returns The plan or the first refusal: unordered keys, a missing or
 *   inadmissible support, an unreachable plant, unavailable terrain under
 *   the seated pelvis, or a posture other than `stand` or `sit`.
 */
export function pose<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: IAutoMovieMotionLegged.IPose<Gait, Effector, Link>,
): IAutoMovieMotionLegged.IPoseResult<Link> {
  return prepareLeggedPosture(props);
}
