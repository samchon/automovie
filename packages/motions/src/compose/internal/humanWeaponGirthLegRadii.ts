import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanWeaponGirthLegRadiiBody } from "./IHumanWeaponGirthLegRadiiBody";
import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";

/*
 * The girths of a striking limb's capsules: the radii a shown leg's and a shown
 * arm's tapered capsules carry at their joints, and a capsule's radius at a
 * share of its axis.
 */
/*
 * A shown leg's girths at its joints, metres, as its tapered capsules' radii:
 * the thigh narrows from its own radius at the hip to the shank's at the
 * knee, where the shown thigh meets the shank, and the shank from there to
 * the foot capsule's radius at the ankle (half the foot's depth,
 * `FOOT_RADIUS_SHARE`), which the foot keeps to the ball.
 * Parameter body: The leg's body.
 * Returns: The thigh's, the shank's and the foot's end radii.
 */
export function humanWeaponGirthLegRadii(
  body: IHumanWeaponGirthLegRadiiBody,
): [HumanWeaponGirthGirthRadii, HumanWeaponGirthGirthRadii, HumanWeaponGirthGirthRadii] {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const foot: number = FOOT_RADIUS_SHARE * m.ankleHeight;
  return [
    [m.thighRadius, m.shankRadius],
    [m.shankRadius, foot],
    [foot, foot],
  ];
}

/*
 * The foot capsule's radius as a share of the ankle height (provisional: half
 * the foot's depth).
 */
const FOOT_RADIUS_SHARE: number = 0.5;
