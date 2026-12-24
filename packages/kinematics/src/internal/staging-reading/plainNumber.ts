import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieNumberTable,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingManner,
  IAutoMovieStagingNumber,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { admitManner } from "./admitManner";
import { checkNumber } from "./checkNumber";
import { checkRising } from "./checkRising";
import { drawNumber } from "./drawNumber";
import { entryFrameNames } from "./entryFrameNames";
import { findManners } from "./findManners";
import { resolveBodyFrame } from "./resolveBodyFrame";
import { resolveCoordinate } from "./resolveCoordinate";
import { restFrame } from "./restFrame";

/**
 * Compute a number from what it depends on: a range, a length, the weight, a value of a
 * manner or a draw. `null` with the fault in the report.
 */
export function plainNumber(
  reading: IReading,
  entry: IReadingEntry,
  segments: ReadingPath,
  value: Exclude<IAutoMovieStagingNumber, number>,
): number | null {
  const { report, staging } = reading;
  switch (value.type) {
    case "range": {
      const use: IAutoMovieResolvedCoordinateUse | null = resolveCoordinate(
        reading,
        [...segments, "coordinate"],
        value.coordinate,
      );
      if (use === null) return null;
      const parts: readonly IAutoMovieResolvedCoordinate[] = Array.from(
        use.coordinates,
        (one: number) => reading.rigs[use.body]!.coordinates[one]!,
      );
      const least: number = parts.reduce(
        (sum: number, part): number => sum + part.least,
        0,
      );
      const most: number = parts.reduce(
        (sum: number, part): number => sum + part.most,
        0,
      );
      if (least > -Infinity && most < Infinity)
        return least +
        value.share * (most -
        least);
      refuse(
        "range",
        "coordinate",
        "A coordinate with both limits",
        `"${value.coordinate.of}" has no limit on one side.`,
        "State the number itself.",
      );
      return null;
    }
    case "length": {
      const names = entryFrameNames(reading, entry);
      const from: IAutoMovieResolvedFrame | null = resolveBodyFrame(
        names,
        report,
        [...segments, "from"],
        value.from,
      );
      const to: IAutoMovieResolvedFrame | null = resolveBodyFrame(
        names,
        report,
        [...segments, "to"],
        value.to,
      );
      if (from === null || to === null) return null;
      if (from.type === "fixed" && to.type === "fixed" && from.body === to.body)
        return value.share *
        V.distance(restPlace(from), restPlace(to));
      refuse(
        "unsupported",
        "to",
        "Two frames that links of one body carry",
        "The distance at rest is only known inside one body.",
        "Name two frames of one body.",
      );
      return null;
    }
    case "pendulum": {
      const length: number | null = typeof value.length === "number"
        ? value.length
        : plainNumber(reading, entry, [...segments, "length"], value.length);
      const fall: number = V.length(staging.gravity);
      if (
        length === null ||
        checkNumber(report, [...segments, "length"], length, { above: 0, unit: "m" }) === false
      )
        return null;
      if (fall > 0)
        return value.share *
        Math.sqrt(value.as === "time" ? length / fall : length * fall);
      refuse(
        "range",
        "as",
        "A staging with weight",
        "Without weight nothing swings.",
        "State the number itself, or the gravity.",
      );
      return null;
    }
    case "table":
      return readTable(value);
    case "drawn":
      return drawNumber(reading, entry, segments, value);
  }

  function restPlace(
    { body, link, transform }: Extract<IAutoMovieResolvedFrame, { readonly type: "fixed" }>,
  ): IAutoMovieVector3 {
    return Rigid.preparePoint(restFrame(reading, body, link))(
      transform.position,
    );
  }

  function readTable(
    { by, rows, otherwise }: IAutoMovieNumberTable,
  ): number | null {
    if (
      checkRising(report, [...segments, "rows"], "at", rows.map((
      { at },
    ): number => at), 1) ===
      false
    )
      return null;
    const manners: readonly IReadingEntry[] = findManners(
      reading,
      entry,
      (manner): boolean => valueOf(manner) !== undefined,
    );
    const manner: IReadingEntry | null = admitManner(
      reading,
      entry,
      [...segments, "by"],
      `"${by}"`,
      manners,
    );
    if (manner === null) {
      if (manners.length > 0) return null;
      if (otherwise !== undefined) return otherwise;
      refuse(
        "missing",
        "by",
        "A manner that gives this value",
        `No manner gives "${by}" to "${entry.node.id}".`,
        "Add the value to a manner of the body, or state otherwise.",
      );
      return null;
    }
    reading.usedValues.add(`${manner.segments.join(".")} ${by}`);
    const at: number = valueOf(manner.node as IAutoMovieStagingManner)!;
    const next: number = rows.findIndex((row): boolean => row.at >= at);
    if (next < 0) return rows[rows.length - 1]!.value;
    if (next === 0) return rows[0]!.value;
    const [low, high] = [rows[next - 1]!, rows[next]!];
    return low.value +
      ((at -
      low.at) /
      (high.at -
      low.at)) * (high.value -
      low.value);

    function valueOf({ values }: IAutoMovieStagingManner): number | undefined {
      return values?.find(({ name }): boolean => name === by)?.value;
    }
  }

  function refuse(
    kind: "range" | "unsupported" | "missing",
    field: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    addFinding(report, {
      kind,
      segments: [...segments, field],
      expected,
      reason,
      fix,
    });
  }
}
