import type {
  IAutoMovieContinuityTolerances,
  IAutoMovieResolveBeatProps,
  IAutoMovieValidateFilmContinuity,
  IAutoMovieConstraintValidation,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineBeat } from "../../film/AutoMovieEngineBeat";
import { compareContinuityBoundary } from "../motion-validation/compareContinuityBoundary";
import { readContinuityTolerances } from "../motion-validation/readContinuityTolerances";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import type { IBeatBoundary } from "./IBeatBoundary";

/**
 * Resolve end/opening states in playback order and compare adjacent beat
 * boundaries for advisory discontinuity.
 */
export function validateFilmContinuity(
  props: IAutoMovieValidateFilmContinuity.IProps,
): IAutoMovieConstraintValidation {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  const tolerances: IAutoMovieContinuityTolerances | null =
    readContinuityTolerances(
      props.positionTolerance,
      props.facingToleranceDeg,
      "$input",
      collector,
    );
  if (tolerances === null || props.beats.length < 2)
    return collector.toValidation();

  const snapshots: IBeatBoundary[] = props.beats.map(
    (beat: IAutoMovieResolveBeatProps): IBeatBoundary => ({
      end: AutoMovieEngineBeat.resolveBeatEnd(beat),
      opening: AutoMovieEngineBeat.resolveBeatOpening(beat),
    }),
  );
  for (let i: number = 1; i < snapshots.length; ++i)
    compareContinuityBoundary(
      snapshots[i - 1]!.end,
      snapshots[i]!.opening,
      `$input.beats[${i}]`,
      tolerances,
      collector,
    );
  return collector.toValidation();
}
