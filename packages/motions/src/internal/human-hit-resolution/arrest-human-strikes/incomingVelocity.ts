import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    ? AutoMovieEngineVector3.create()
    : AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(
          weapon.carried(to).position,
          weapon.carried(from).position,
        ),
        1 / (to - from),
      );
}
