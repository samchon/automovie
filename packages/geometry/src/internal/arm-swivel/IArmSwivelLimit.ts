import type {
  AutoMovieHumanoidBone,
  IAutoMovieScanJointRom,
} from "@automovie/interface";

/** One joint limit exceeded by more than the range-of-motion tolerance. */
export interface IArmSwivelLimit {
  /** The joint that is out of range. */
  readonly joint: AutoMovieHumanoidBone;

  /** The clinical axis or the combined swing that is out of range. */
  readonly axis: IAutoMovieScanJointRom.Part;

  /** The angle read, degrees. */
  readonly actualDegrees: number;

  /** How far it lies past the limit, degrees. */
  readonly excessDegrees: number;
}
