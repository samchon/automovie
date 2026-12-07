import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type { IHumanGloveProbe } from "../IHumanGloveProbe";

import type { Digit } from "./Digit";

export interface IStall {
  digit: Digit;
  bone: AutoMovieHumanoidBone;
  surface: readonly number[];
  cap: readonly number[];
  solids: readonly IHumanGloveProbe[];
  near: number;
  far: number;
}
