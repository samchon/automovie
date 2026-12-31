import type { IAutoMovieStagingReportRound } from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IFault } from "../least-work/IFault";
import type { IRound } from "../leg-solving/IRound";

/**
 * Tell of rounds that stalled or reached their limit before they settled.
 *
 * The witness names the work and its bodies, so that whoever reads the finding beside the report knows the
 * same rounds again without reading its prose.
 *
 * @param segments The place at which it is told.
 */
export function tellRound(
  {
    work, bodies, interval, rounds, remains, termination = "exhausted", attempts,
  }: IAutoMovieStagingReportRound & { readonly attempts?: IRound.IAttempts },
  segments: readonly (string | number)[],
): AutoMovieKinematicsStepPlaying.IFinding {
  const source = work === "momentum" || work === "clearance"
    ? "the selected movement"
    : "the last attempt";
  const stop = termination === "stalled" ? "stalled" : "reached their limit";
  const history = attempts ? describeAttempts(attempts) : "";
  const count = attempts
    ? `${rounds} ${rounds === 1 ? "repair" : "repairs"} and ${attempts.renewals} ${attempts.renewals === 1 ? "renewal" : "renewals"}`
    : `${rounds} ${rounds === 1 ? "round" : "rounds"}`;
  const { reserve }: IFault["remains"] = remains;
  const at: string = reserve
    ? ` at ${reserve.second} s on the ${reserve.side}${reserve.origin ? ` (${reserve.origin})` : ""}`
    : "";
  const task: string = `round:${work}:${JSON.stringify(bodies)}`;
  return {
    ...AutoMovieKinematicsFindingPlacing.write({
      kind: "undecided",
      severity: "warning",
      segments,
      value: rounds,
      expected: `All ${work} rounds settled within the round limit`,
      reason: `The ${work} rounds for ${bodies.join(", ")} ${stop} after ${count} from ${interval.start} s to ${interval.end} s with ${remains.value} ${remains.unit} remaining in ${source}${at}.${history}`,
      fix: work === "meeting"
        ? "Give the meeting bodies more room or time so contact rounds settle."
        : "Check the selected movement and its answers before changing the constraints.",
    }),
    termination,
    witness: {
      task: reserve
        ? `${task}:reserve:${JSON.stringify(
            [reserve.second, reserve.side, reserve.origin, String(remains.value), reserve.limits],
            // JSON has no infinity, and an open bound must stay apart from a missing one.
            (_key, value: unknown) => typeof value === "number" && Math.abs(value) === Infinity
              ? { number: String(value) }
              : value,
          )}`
        : task,
      measured: remains.value,
      unit: remains.unit,
      interval: { start: interval.start, end: interval.end },
    },
  };
}

/** A measured miss always belongs to the selection, even when a later attempt failed. */
function describeAttempts({ selected, rejected, reason }: IRound.IAttempts): string {
  const source = ` Attempt ${selected} supplied the measurement.`;
  switch (reason) {
    case "limit": return source;
    case "failed": return `${source} Attempt ${rejected} failed.`;
    case "tie": return `${source} Attempt ${rejected} tied its score and was rejected.`;
    case "worse": return `${source} Attempt ${rejected} scored worse and was rejected.`;
    case "no-progress": return `${source} The remaining work saw no further improvement.`;
  }
}
