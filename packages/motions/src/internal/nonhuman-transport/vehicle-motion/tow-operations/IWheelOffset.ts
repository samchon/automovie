import type { IAutoMovieVehicle } from "@automovie/interface";

/** A wheel and its lateral offset from its axle's centre, metres. */
export interface IWheelOffset<Link extends string> {
  wheel: IAutoMovieVehicle.IWheel<Link>;
  offset: number;

  /** Its spin joint's value for an unwrapped angle, degrees. */
  travel: (degrees: number) => number;

  /** Where its roll stands among the integrated values. */
  slot: number;
}
