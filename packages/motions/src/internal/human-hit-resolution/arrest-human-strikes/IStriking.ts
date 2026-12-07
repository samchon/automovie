import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanSweptWeapon } from "../IHumanSweptWeapon";

/**
 * One weapon of one placed action.
 */
export interface IStriking {
  /** Its person. */
  person: IAutoMovieMotionHumanSegment.IPerson;

  /** Its action. */
  segment: IAutoMovieMotionHumanSegment;

  /** The weapon. */
  weapon: IAutoMovieMotionHumanPreparedWeapon;

  /** The limb it strikes with; none for a weapon on the head or the trunk. */
  limb: AutoMovieHumanLimb | undefined;

  /** The weapon as the search sweeps it. */
  swept: IHumanSweptWeapon;
}
