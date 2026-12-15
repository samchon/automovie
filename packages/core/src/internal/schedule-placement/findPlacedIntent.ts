import type {
  IAutoMovieIntent,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

/** Find the leading entry among this part's writes and any nested demands. */
export function findPlacedIntent(
  entries: readonly IAutoMovieScheduleEntry[],
  before: number,
  intent: IAutoMovieIntent | undefined,
): IAutoMovieScheduleEntry | undefined {
  if (intent === undefined) return undefined;
  for (let i: number = before; i < entries.length; ++i) {
    const entry: IAutoMovieScheduleEntry = entries[i]!;
    if (entry.intent === intent) return entry;
  }
  return undefined;
}
