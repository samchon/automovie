import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

import { humanWeaponFirst } from "./humanWeaponFirst";
import type { IHumanWeaponRide } from "./IHumanWeaponRide";
import type { IHumanWeaponStop } from "./IHumanWeaponStop";

/*
 * A strike's committed stop and the stopped limb's ride on the body it met
 * (`HumanWeaponRide`): the performance commits the first contact the weapon made
 * (`IAutoMovieMotionHumanActionPlan.stop`), and the plan's preparation solves
 * the ride on it; before that, and on a strike that met nothing, a posture is
 * shown as the strike's own trajectory gives it.
 * Parameter ride: Solves the ride on a committed contact, from the strike's
 * prepared geometry.
 * Returns: The stop.
 */
export function HumanWeaponStop(
  ride: (met: IAutoMovieMotionWeaponContact) => IHumanWeaponRide,
): IHumanWeaponStop {
  let met: IAutoMovieMotionWeaponContact | null = null;
  let rode: IHumanWeaponRide | undefined;
  return {
    met: (): IAutoMovieMotionWeaponContact | null => met,
    stop: (found: readonly IAutoMovieMotionWeaponContact[]): number | null => {
      met = humanWeaponFirst(found);
      // The ride is solved on the stop it was given: a stop committed now
      // makes it another, which the next preparation solves.
      rode = undefined;
      return met === null ? null : met.seconds;
    },
    prepare: (): void => {
      rode = met === null ? undefined : ride(met);
    },
    carry: (
      posture: IAutoMovieMotionHumanPosture,
      limb: AutoMovieHumanLimb,
      seconds: number,
    ): IAutoMovieMotionHumanPosture =>
      rode === undefined ? posture : rode.carry(posture, limb, seconds),
  };
}
