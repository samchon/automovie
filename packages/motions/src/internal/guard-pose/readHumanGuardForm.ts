import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { HUMAN_GUARD_RANGES } from "./HUMAN_GUARD_RANGES";
import type { IHumanGuardForm } from "./IHumanGuardForm";

/**
 * The stance this performer takes in this occurrence: every quantity of
 * `HUMAN_GUARD_RANGES` read at the skill and moved by the performer's style
 * and the take's scatter, with the report entries of the reads.
 */
export function readHumanGuardForm(context: IAutoMovieMotionHumanActionContext): {
  form: IHumanGuardForm;
  variations: IAutoMovieMotionHumanVariation.IUse[];
} {
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  function read(range: IAutoMovieMotionHumanVariation.IRange): number {
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range });
    variations.push(quantified.use);
    return quantified.value;
  }
  return {
    form: {
      length: read(HUMAN_GUARD_RANGES.length),
      turn: read(HUMAN_GUARD_RANGES.turn),
      knee: read(HUMAN_GUARD_RANGES.knee),
      tuck: read(HUMAN_GUARD_RANGES.tuck),
      bounce: read(HUMAN_GUARD_RANGES.bounce),
      rate: read(HUMAN_GUARD_RANGES.rate),
    },
    variations,
  };
}
