import type { IAutoMovieStagingReportRound } from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * Tell of rounds that stopped at their limit before they settled.
 *
 * The witness names the work and its bodies, so that whoever reads the finding beside the report knows the
 * same rounds again without reading its prose.
 *
 * @param segments The place at which it is told.
 */
export function tellRound(
  { work, bodies, interval, rounds, remains }: IAutoMovieStagingReportRound,
  segments: readonly (string | number)[],
): AutoMovieKinematicsStepPlaying.IFinding {
  return {
    ...AutoMovieKinematicsFindingPlacing.write({
      kind: "undecided",
      severity: "warning",
      segments,
      value: rounds,
      expected: `All ${work} rounds settled within the round limit`,
      reason: `The ${work} rounds for ${bodies.join(", ")} stopped after ${rounds} rounds from ${interval.start} s to ${interval.end} s with ${remains.value} ${remains.unit} remaining in the last attempt.`,
      fix: work === "meeting"
        ? "Give the meeting bodies more room or time so contact rounds settle."
        : "Check the selected movement and its answers before changing the constraints.",
    }),
    termination: "exhausted",
    witness: {
      task: `round:${work}:${JSON.stringify(bodies)}`,
      measured: remains.value,
      unit: remains.unit,
      interval: { start: interval.start, end: interval.end },
    },
  };
}
