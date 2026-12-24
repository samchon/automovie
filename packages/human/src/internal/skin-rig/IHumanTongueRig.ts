import type {
  IAutoMovieHumanTongueMotion,
  IAutoMovieSkinFloor,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";

/** The chain of a tongue, by the anatomy of its mouth: its helpers, their motions, their floor and their weights. */
export interface IHumanTongueRig {
  /** The tongue helpers under `jaw`, each after its parent, `tongueBase` first. */
  helpers: IHumanHelper[];

  /** Each tongue pose field's motions of the helpers. */
  motions: IAutoMovieHumanTongueMotion[];

  /** The motions of the helpers by the tongue's channels. */
  expressionJoints: IHumanChannelMotion[];

  /** The floor of the mouth, which stops every pose of the helpers. */
  floor: IAutoMovieSkinFloor;

  /**
   * The weights a rest point of the tongue carries.
   *
   * @param point The point, metres.
   * @returns Each joint with a positive weight and its weight, unnormalized.
   */
  weigh(point: readonly number[]): Map<string, number>;
}
