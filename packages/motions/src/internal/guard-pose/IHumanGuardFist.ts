import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * What a fist's place in the guard is read from.
 */
export interface IHumanGuardFist {
  /**
   * The jaw's point on this side, world metres.
   */
  jaw: IAutoMovieVector3;

  /**
   * The face's horizontal lateral direction toward this hand, unit.
   */
  outward: IAutoMovieVector3;

  /**
   * The ear's point on this side, world metres.
   */
  ear: IAutoMovieVector3;

  /**
   * The shoulder, world metres.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The face's horizontal forward, unit.
   */
  forward: IAutoMovieVector3;

  /**
   * The forearm's radius, metres.
   */
  forearmRadius: number;

  /**
   * The forearm, metres.
   */
  forearm: number;

  /**
   * How far this is the leading hand, 0 (rear) to 1 (lead).
   */
  leading: number;

  /**
   * Whether the guard is a boxing guard.
   */
  boxing: boolean;
}
