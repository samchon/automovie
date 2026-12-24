import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { spokenBy } from "../human-speech/spokenBy";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPerformanceTiming } from "../performance/IPerformanceTiming";
import { resolveInstant } from "../performance/resolveInstant";

/** The film second of a cue that cuts an action, among its own rows or what was placed before it; null while nothing gives it. */
export function cueSecond(
  call: IPerformanceCall,
  cue: Context.IData<Performance.ICue>,
  rows: readonly Reader.IAction[],
  prior: Pick<IPerformanceTiming, "actions" | "cues" | "interactions" | "speech">,
  placed: ReadonlyMap<IAutoMovieMotionOccurrence, Pick<IHumanAction, "row" | "parts">>,
): { readonly second: number; readonly row?: Reader.IAction } | null {
  let row: Reader.IAction | undefined;
  const own: boolean = cue.type === "instant" &&
    cue.performer === call.performer &&
    cue.anchor === call.action.id;
  const second: number | null = own
    ? resolveInstant({ ...prior, actions: rows }, cue, (found) => {
        row = found;
      })
    : resolveInstant(
        cue.type === "speech"
          ? {
              ...prior,
              speech: [
                ...[...placed.values()].flatMap(spokenBy),
                ...prior.speech ?? [],
              ],
            }
          : prior,
        cue,
      );
  return second === null ? null : { second, row };
}
