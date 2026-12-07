import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanConicReliefTwin } from "./humanConicReliefTwin";

/**
 * A family's nets from their stored list, in its order: a net written whole or through `mirrored` stands as it is, and a twin is the
 * reflection of the net it names, which must stand before it.
 */
export function humanConicReliefList(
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
      humanConicReliefTwin(original, {
        name: entry.name,
        phases: entry.phases,
        axis: entry.axis,
        ...(entry.turn === undefined ? {} : { turn: entry.turn }),
      }),
    );
  }
  return out;
}

/**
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
