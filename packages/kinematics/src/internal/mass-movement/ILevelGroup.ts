import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelWish } from "./ILevelWish";

/** A group whose places and vectors are told in axes with y against the weight. */
export interface ILevelGroup {
  /** Turns vectors. */
  readonly turn: ILevelFrame;

  /** Turns places. Its origin lies below the first place of the centre. */
  readonly set: ILevelFrame;

  /**
   * Whether the place where the whole load presses on one level plane tells the movement
   * of each phase.
   */
  readonly pressed: boolean;

  /** Free fall, metres per second squared. */
  readonly gravity: number;

  readonly start: AutoMovieKinematicsMassMovement.IState;
  readonly end: AutoMovieKinematicsMassMovement.IState | null;
  readonly phases: readonly ILevelPhase[];
  readonly wishes: readonly ILevelWish[];

  /** In world axes. */
  readonly base: IAutoMovieStagedCurve | null;

  /** In world axes. */
  readonly repeats: AutoMovieKinematicsMassMovement.IRepeat | null;
}
