import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedWeapon,
} from "@automovie/interface";

/** A limb that meets other performers from one action second to another. */
export interface ILimbOffer
  extends Pick<IAutoMovieMotionHumanPreparedWeapon, "telegraph" | "record"> {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** The action second it starts to stop on contact. */
  start: number;

  /** The action second it passes through space freely again, after `start`. */
  end: number;
}
