import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieDeliveryCrop } from "./IAutoMovieDeliveryCrop";

/** Coverage of a clip at one moment, and the part of the picture that it covers. */
export interface IAutoMovieSequenceClipKey {
  /**
   * Production seconds after the start of the clip, increasing from key to key.
   *
   * @minimum 0
   */
  readonly at: number;
  /**
   * Share of the picture under the clip that it covers.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly weight: number;
  /**
   * Part of the clip's own picture to show. Omitted, all of it.
   *
   * It fills `place`, so another aspect than that of `place` stretches it.
   */
  readonly crop?: IAutoMovieDeliveryCrop;
  /** Part of the film's picture in which the clip lies. Omitted, all of it. */
  readonly place?: IAutoMovieDeliveryCrop;
  /**
   * Closed outline inside `place` outside of which the clip shows nothing.
   *
   * Points go from 0 to 1 over the width and the height of `place`, from its top
   * left. Between two keys with equally many points each point moves in a line.
   * Otherwise the outline of the earlier key holds until the later one.
   *
   * @minItems 3
   */
  readonly matte?: readonly IAutoMovieVector2[];
}
