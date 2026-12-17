import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanNasalReliefParams } from "./IHumanNasalReliefParams";

/** Fitted wall or cutter sections in the local nasal chart (Own). */
export interface IHumanNasalFamilyParams {
  readonly name: "nose" | "nostril";
  /** Number of median subdivisions per arc in the section fit. */
  readonly depth: number;
  readonly halves: number[];
  readonly knots: number[];
  readonly values: number[][];
  readonly tips: NonNullable<IAutoMovieHumanConicLoft.IFamily["tips"]>;
  readonly reliefs?: readonly IHumanNasalReliefParams[];
}
