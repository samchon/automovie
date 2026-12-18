import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieRandom,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import type { ICueTrackOutcome } from "./ICueTrackOutcome";
import { placeBeatCues } from "./placeBeatCues";

/**
 * Place one person's strokes among many, from `start` up to but not at `end`.
 *
 * The person either joins the shared rhythm or keeps a rate of their own. The
 * choice and the own rhythm are separate draws keyed by the person, so another
 * person changes neither.
 */
export function placePulseCues(
  track: IAutoMovieMotionHumanCueTrack.IPulse,
): ICueTrackOutcome {
  const { start, end, own, shared }: IAutoMovieMotionHumanCueTrack.IPulse =
    track;
  for (const admitted of [
    admitHumanNumericRange("shared.chance", shared.chance, {
      kind: "range", minimum: 0, maximum: 1, unit: "",
    }),
    admitHumanNumericRange("end", end, {
      kind: "range", minimum: start, maximum: null, open: "minimum", unit: "s",
    }),
    admitHumanNumericRange("shared.rate", shared.rate, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "strokes per second",
    }),
    admitHumanNumericRange("own.minimum", own.minimum, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "strokes per second",
    }),
    admitHumanNumericRange("own.maximum", own.maximum, {
      kind: "range", minimum: own.minimum, maximum: null, unit: "strokes per second",
    }),
  ])
    if (!admitted.success) return admitted;
  // A draw is below 1, so a chance of 1 always joins and one of 0 never does.
  if (draws(track, "join").float(0) < shared.chance)
    return strokes(start, end, shared.rate);
  const solo: IAutoMovieRandom = draws(track, "solo");
  const rate: number =
    own.minimum + (own.maximum - own.minimum) * solo.float(0);
  return strokes(
    track.staggered ? start + solo.float(1) / rate : start,
    end,
    rate,
  );
}

/** One person's stream for one decision. */
function draws(
  { seed, key }: Pick<IAutoMovieMotionHumanCueTrack.IPulse, "seed" | "key">,
  decision: "join" | "solo",
): IAutoMovieRandom {
  return AutoMovieCoreRandom.createRandom(
    AutoMovieCoreRandom.deriveSeed(seed, key, decision),
  );
}

/** The strokes at one rate that fall before the end. */
function strokes(first: number, end: number, rate: number): ICueTrackOutcome {
  if (first >= end) return { success: true, value: [] };
  const beats: ReturnType<typeof placeBeatCues> = placeBeatCues({
    start: first,
    bpm: rate * 60,
    count: Math.ceil((end - first) * rate),
  });
  if (!beats.success) return beats;
  return {
    ...beats,
    value: beats.value.filter(
      ({ name, time }: IAutoMovieScheduleCue): boolean =>
        name === "beat" && time < end,
    ),
  };
}
