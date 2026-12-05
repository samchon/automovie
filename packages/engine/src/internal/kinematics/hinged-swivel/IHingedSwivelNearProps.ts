import type { IAutoMovieSwivelNear } from "@automovie/interface";

import type { IHingedSwivelScore } from "./IHingedSwivelScore";

export interface IHingedSwivelNearProps<
  T extends IHingedSwivelScore,
> {
  /**
   * The seed's branch's scored candidate at a swivel, degrees.
   */
  probe: (angle: number) => T;

  /**
   * The seed to continue.
   */
  near: IAutoMovieSwivelNear;

  /**
   * The swivel the search is centred on, degrees in the seed's own turn: the
   * admissible swivel nearest the seed where the caller knows it; absent, the
   * seed's.
   */
  start?: number;

  /**
   * The branch's closed-form candidate swivels, degrees in any turn; absent or
   * null when the caller has none.
   */
  closed?: readonly number[] | null;

  /**
   * Whether a legal closed-form candidate meets every requested term; absent,
   * legality alone decides.
   */
  met?: (candidate: T) => boolean;
}
