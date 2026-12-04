import type { IAutoMovieHumanConicRelief, IAutoMovieLoftRelief } from "@automovie/interface";

import { twin } from "./twin";

export function list(
  entries: readonly (
    | IAutoMovieHumanConicRelief.IEntry
    | IAutoMovieHumanConicRelief.ILegacyEntry
  )[],
): IAutoMovieLoftRelief[] {
  const out: IAutoMovieLoftRelief[] = [];
  for (const raw of entries) {
    const entry: IAutoMovieHumanConicRelief.IEntry = admitEntry(raw);
    if (entry.type === "direct") {
      out.push(entry.net);
      continue;
    }
    const original: IAutoMovieLoftRelief | undefined = out.find(
      (relief: IAutoMovieLoftRelief): boolean => relief.name === entry.twin,
    );
    if (original === undefined)
      throw new Error(
        "list: " +
          entry.name +
          " reflects " +
          entry.twin +
          ", which does not stand before it",
      );
    out.push(
      twin(original, {
        name: entry.name,
        phases: entry.phases,
        axis: entry.axis,
        ...(entry.turn === undefined ? {} : { turn: entry.turn }),
      }),
    );
  }
  return out;
}

/*
 * Tag an untagged stored entry once, so `list` reads only the tag. Generated
 * family data still writes nets and twins untagged; an untagged entry is a
 * twin exactly when it names the net it reflects.
 */
function admitEntry(
  entry: IAutoMovieHumanConicRelief.IEntry | IAutoMovieHumanConicRelief.ILegacyEntry,
): IAutoMovieHumanConicRelief.IEntry {
  if (entry.type !== undefined) return entry;
  return entry.twin === undefined
    ? { type: "direct", net: entry }
    : { ...entry, type: "reflected" };
}
