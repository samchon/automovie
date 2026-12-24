import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand as Hand,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IJoiningCore } from "../finger-joining/IJoiningCore";
import type { IJoiningHand } from "../finger-joining/IJoiningHand";

/** What the hands of a scene know of each other when they join their fingers. */
export interface IHandJoinings {
  /** A hand taken off its arm. */
  measure(
    performer: string,
    side: AutoMovieHumanSide,
  ): IAutoMovieResult<IJoiningHand, IAutoMovieCompilerFinding, null>;
  /** The joining that a hand states for a hold that shares an instant with this one. */
  stated(
    performer: string,
    side: AutoMovieHumanSide,
    hold: IAutoMovieMotionInterval,
  ): Hand.Joining | undefined;
  /** Where the digits of a hand that joined earlier lie during this hold, in its own frame. */
  lying(
    performer: string,
    side: AutoMovieHumanSide,
    hold: IAutoMovieMotionInterval,
  ): readonly IJoiningCore[] | undefined;
  /** Keep the digits of a hand that has now joined. */
  lay(
    performer: string,
    side: AutoMovieHumanSide,
    hold: IAutoMovieMotionInterval,
    cores: readonly IJoiningCore[],
  ): void;
}
