import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import type { IHumanHairHelix } from "./IHumanHairHelix";

/** What the growth of a cut by length reads. */
export interface IHumanHairCut {
  readonly style: Exclude<IAutoMovieHumanScalpHair["style"], "bob">;

  /**
   * Longest hair, straightened, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** Curl of the hair, null when straight. */
  readonly helix: IHumanHairHelix | null;

  /**
   * Points of every hair from root to tip.
   *
   * @type uint32
   * @minimum 2
   */
  readonly points: number;
}
