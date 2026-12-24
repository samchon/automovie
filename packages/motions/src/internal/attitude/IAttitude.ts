import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { ICarriage } from "../carriage/ICarriage";
import type { besides } from "../gesture/besides";

/** One of several attitudes a body passes through, each growing out of the last. */
export interface IAttitude extends besides.IBody {
  /**
   * The instant it is reached, unlike that of any other. It starts to give way to
   * the next one, or to the entered posture, at `<name>Leave`.
   */
  readonly name: string;

  /**
   * Seconds from the attitude before, or from the entered posture. As this one
   * comes the one before goes.
   *
   * @exclusiveMinimum 0
   */
  readonly approach: number;

  /** How long it stays, more than 0 seconds. */
  readonly hold: IAutoMovieMotionHumanPhases.Length;

  /**
   * Where each hand is; a hand left out goes back to where it was entered.
   *
   * @maxItems 2
   */
  readonly hands?: readonly ICarriage.Hand[];

  /** Movements that come and go while it stays, such as nods; none when absent. */
  readonly swings?: readonly ICarriage.ISwing[];
}
