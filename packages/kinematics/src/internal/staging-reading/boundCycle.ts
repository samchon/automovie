import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingCycle,
  IAutoMovieStagingCyclePeriod,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import { addDuration } from "./addDuration";
import { alignUnkeyedDraws } from "./alignUnkeyedDraws";
import { checkMirrors } from "./checkMirrors";
import { entryFrameNames } from "./entryFrameNames";
import { findMirror } from "./findMirror";
import { findMoment } from "./findMoment";
import { mirrorFrame } from "./mirrorFrame";
import { readFrame } from "./readFrame";
import { readNumber } from "./readNumber";
import { resolveFrame } from "./resolveFrame";

/** Bound the passes of a cycle, and test what it states beside its members. */
export function boundCycle(
  reading: IReading,
  entry: IReadingEntry,
  node: IAutoMovieStagingCycle,
): void {
  const { segments, address, cycle } = entry;
  const { least, most, prefers } = node.period;
  const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "period"];
  node.members.forEach(({ symmetries }, member: number): void =>
    checkMirrors(reading, [...segments, "members", member], symmetries),
  );
  const low: number = least === undefined
    ? reading.staging.tolerance.time
    : readNumber(reading, entry, [...place, "least"], least, {
        above: 0,
        unit: "s",
      });
  const high: number = most === undefined
    ? Infinity
    : readNumber(
        reading,
        entry,
        [...place, "most"],
        most,
        {
          above: 0,
          unit: "s",
        },
        least === undefined ? undefined : alignUnkeyedDraws(reading, least, most, place.length + 1, ["period", "least"]),
      );
  if (least !== undefined && most !== undefined)
    AutoMovieGeometryRigReadingOperations.checkRange(reading.report, place, { least: low, most: high });
  const wish: IAutoMovieResolvedDuration["prefers"] = prefers === undefined
    ? null
    : typeof prefers === "object" && "metres" in prefers
      ? wayOf(prefers)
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

  function wayOf(
    way: IAutoMovieStagingCyclePeriod.IWay,
  ): IAutoMovieResolvedDuration.IWay | null {
    const frame: IAutoMovieResolvedFrame | null = frameOf("frame", way.frame);
    const within: IAutoMovieResolvedFrame | null = frameOf("in", way.in);
    const metres: number = readNumber(
      reading,
      entry,
      [...place, "prefers", "metres"],
      way.metres,
      { above: 0, unit: "m" },
    );
    return frame && within && { type: "way", frame, in: within, metres };
  }

  function frameOf(
    field: "frame" | "in",
    frame: IAutoMovieFrameReference,
  ): IAutoMovieResolvedFrame | null {
    const at: AutoMovieGeometryRigReadingOperations.ReadingPath = [...place, "prefers", field];
    // The cycle may stand in a member that is read through a symmetry.
    const mirrored: PlainFrame = entry.symmetries.reduce(
      (one: PlainFrame, symmetry): PlainFrame => {
        const mirror: IMirror | null = findMirror(reading, segments, symmetry);
        return mirror === null
          ? one
          : mirrorFrame(reading, mirror, at, one).frame;
      },
      readFrame(reading, entry, at, frame),
    );
    return resolveFrame(
      entryFrameNames(reading, entry),
      reading.report,
      at,
      mirrored,
    );
  }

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
