import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

type Digit = Motion.IPowerDigit["digit"];

/** How the fingers of a hand make room for those of the hand that it joins. */
export interface IFingerJoining {
  /** The abduction in degrees with which a finger passes between two of the other hand. */
  readonly aside?: ReadonlyMap<Digit, number>;
  /** The radius of the finger that hangs in the bend of each hooked one. */
  readonly hooks?: ReadonlyMap<Digit, number>;
}
