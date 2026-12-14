import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { CONTACT } from "../../action-placement/human-segment-clock/CONTACT";
import type { IHumanSweptWeapon } from "../IHumanSweptWeapon";

/** Differentiate the free path inside the weapon's live span. */
export function incomingVelocity(
  weapon: IHumanSweptWeapon,
  t: number,
): IAutoMovieVector3 {
  const from: number = Math.max(weapon.start, t - CONTACT);
  const to: number =
    from < t ? t : Math.min(weapon.end, t + CONTACT);
  return to <= from
    ? AutoMovieCoreVector3.create()
    : AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(
          weapon.carried(to).position,
          weapon.carried(from).position,
        ),
        1 / (to - from),
      );
}
