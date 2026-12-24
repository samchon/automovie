import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IClosurePair } from "../IClosurePair";
import type { ICommand } from "./ICommand";
import type { IFrame } from "./IFrame";

/** The engaged sites and the next stroke. */
export interface IState {
  readonly track: readonly IClosurePair[];
  readonly engaged: readonly string[];
  /** Current slider travel and upper stop in metres, zero for buttons. */
  readonly travel: number;
  readonly stop: number;
  /**
   * Resolve an event during preparation of a material history.
   *
   * Supply unconstrained world XYZ triples and a positive step in seconds.
   * A refusal leaves all input positions and this state unchanged.
   */
  readonly step: (
    positions: ArrayLike<number>,
    duration: number,
    command: ICommand,
  ) => IAutoMovieResult<IFrame, IAutoMovieConstraintError, null>;
}
