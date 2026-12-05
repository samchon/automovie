import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";
import { humanPursuitIntercept } from "./humanPursuitIntercept";

/**
 * Run after a person to arm's length of where they will be, as a chase ends:
 * a chase runs, so it is a row of `intercept` (the run's `run` pace when none
 * is given), never a walk.
 */
export const humanPursuitChase: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["pursuit"]["chase"]
> = AutoMovieMotionHumanActionRow.of("chase", humanPursuitIntercept, {});
