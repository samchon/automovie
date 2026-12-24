import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

/** How the fingers of a hand make room for those of the hand that it joins. */
export interface IJoiningRoom {
  /** The abduction in degrees with which a finger passes between two of the other hand. */
  readonly aside?: ReadonlyMap<Digit, number>;
  /** The radius of the finger that hangs in the bend of each hooked one. */
  readonly hooks?: ReadonlyMap<Digit, number>;
}

type Digit = Motion.IPowerDigit["digit"];
