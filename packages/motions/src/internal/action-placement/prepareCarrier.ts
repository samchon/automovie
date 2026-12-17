import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieIntent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { prepareReadHumanEntry } from "../human-performance-reading/prepareReadHumanEntry";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { ICarrier } from "./ICarrier";
import { carrier } from "./carrier";
import { prepareAdmitStart } from "./prepareAdmitStart";
import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";

/**
 * An intent follows its performer's last placed action whenever it starts,
 * which ends where the schedule ended it; one performed over an action rides
 * the one that carries the body at its start.
 */
export function prepareCarrier(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  intent: IAutoMovieIntent,
  entries: readonly IAutoMovieScheduleEntry[],
  over: boolean,
): (start: number) => IAutoMovieResult<ICarrier, IAutoMovieMotionError, null> {
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const entered: ReturnType<
    typeof prepareFindEnteredHumanSegment<IAutoMovieMotionHumanSegment>
  > | undefined = over
    ? prepareFindEnteredHumanSegment(person.segments)
    : undefined;
  let placed: number = -1;
  let before: IAutoMovieScheduleEntry | undefined;
  let saved: ICarrier | undefined;
  return (
    start: number,
  ): IAutoMovieResult<ICarrier, IAutoMovieMotionError, null> => {
    // Alignment can walk backwards across a carrier or place a dependency.
    // Share only the reader for the current segment and committed prefix.
    let previous: IAutoMovieMotionHumanSegment | undefined;
    if (entered !== undefined) {
      const found: ReturnType<typeof carrier> = carrier(entered, intent, start);
      if (!found.success) return found;
      previous = found.value;
    } else previous = person.segments.at(-1);
    const count: number = entries.length;
    if (!over && count !== placed) {
      before = undefined;
      for (let i: number = count - 1; i >= 0; --i) {
        const entry: IAutoMovieScheduleEntry = entries[i]!;
        if (
          entry.subject !== intent.subject ||
          self.riding[entry.index] === true
        )
          continue;
        before = entry;
        break;
      }
    }
    if (previous !== undefined && before !== undefined)
      previous.end = self.clipped[before.index] ?? before.end;
    if (saved === undefined || count !== placed || previous !== saved.previous) {
      saved = {
        before,
        previous,
        admit: over
          ? prepareAdmitStart(name, undefined, 0)
          : prepareAdmitStart(name, previous, previous?.entryTime ?? 0),
        entry: prepareReadHumanEntry(person, previous),
      };
      placed = count;
    }
    return { success: true, value: saved };
  };
}
