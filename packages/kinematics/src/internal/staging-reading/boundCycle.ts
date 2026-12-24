import type {
  IAutoMovieResolvedDuration,
  IAutoMovieStagingCycle,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadingPath } from "./ReadingPath";
import { addDuration } from "./addDuration";
import { checkRange } from "./checkRange";
import { findMirror } from "./findMirror";
import { findMoment } from "./findMoment";
import { readNumber } from "./readNumber";

/** Bound the passes of a cycle, and test what it states beside its members. */
export function boundCycle(
  reading: IReading,
  entry: IReadingEntry,
  node: IAutoMovieStagingCycle,
): void {
  const { segments, address, cycle } = entry;
  const { least, most, prefers } = node.period;
  const place: ReadingPath = [...segments, "period"];
  node.members.forEach(({ symmetries }, member: number): void => symmetries?.forEach((
    symmetry,
    index: number,
  ): void =>
    void findMirror(reading, [...segments, "members", member, "symmetries", index], symmetry)));
  const low: number = least === undefined
    ? reading.staging.tolerance.time
    : readNumber(reading, entry, [...place, "least"], least, {
        above: 0,
        unit: "s",
      });
  const high: number = most === undefined
    ? Infinity
    : readNumber(reading, entry, [...place, "most"], most, {
        above: 0,
        unit: "s",
      });
  if (least !== undefined && most !== undefined)
    checkRange(reading.report, place, { least: low, most: high });
  const wish: IAutoMovieResolvedDuration["prefers"] = prefers === undefined
    ? null
    : plain(prefers);
  const from: number = findMoment(reading, entry, node.from, [
    ...segments,
    "from",
  ]);
  [from, ...(cycle?.begins ?? [])].forEach((
    begin: number,
    pass: number,
    begins: readonly number[],
  ): void => {
    // Each pass owns its begin and its length, so a pass that does not run takes both away.
    if (pass > 0)
      addDuration(reading, { path: address.path, passes: [...address.passes, pass] }, begins[pass - 1]!, begin, low, high, wish);
  });

  function plain(
    scalar: IAutoMovieStagingScalar,
  ): IAutoMovieResolvedDuration["prefers"] {
    if (typeof scalar === "number" || !("keys" in
      scalar))
      return readNumber(reading, entry, [...place, "prefers"], scalar, { above: 0, unit: "s" });
    return {
      type: "curve",
      keys: scalar.keys.map(({ at, value, rate }, key: number) => ({
        moment: findMoment(reading, entry, at, [
          ...place,
          "prefers",
          "keys",
          key,
          "at",
        ]),
        value: readNumber(
          reading,
          entry,
          [...place, "prefers", "keys", key, "value"],
          value,
          { above: 0, unit: "s" },
        ),
        rate: rate === undefined
          ? null
          : readNumber(
              reading,
              entry,
              [...place, "prefers", "keys", key, "rate"],
              rate,
              {},
            ),
      })),
    };
  }
}
