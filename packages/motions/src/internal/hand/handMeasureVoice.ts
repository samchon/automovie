import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanMeasureFailure,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { measure as measureHumanHandVoiceMeasure } from "../gesture-vocabulary/phrases/measure-human-hand-voice/measure";

/**
 * Read how notes are played without playing them: each note's hand, digit and
 * site, its fret on a fingerboard, and the passage's seconds.
 */
export function handMeasureVoice(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IMeasureVoice,
):
  | IAutoMovieMotionHumanHandVoiced
  | IAutoMovieMotionHumanMeasureFailure {
  try {
    return measureHumanHandVoiceMeasure(context, props).result;
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
