import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieNumberSum,
  IAutoMovieNumberTable,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingManner,
  IAutoMovieStagingNumber,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IDrawOrigin } from "./IDrawOrigin";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { admitManner } from "./admitManner";
import { drawNumber } from "./drawNumber";
import { entryFrameNames } from "./entryFrameNames";
import { evaluateSum } from "./evaluateSum";
import { findManners } from "./findManners";
import { numberBodyIds } from "./numberBodyIds";
import { ownMomentKey } from "./ownMomentKey";
import { readShared } from "./readShared";
import { readTableRows } from "./readTableRows";
import { resolveBodyFrame } from "./resolveBodyFrame";
import { resolveCoordinate } from "./resolveCoordinate";
import { restFrame } from "./restFrame";

/**
 * Compute a number from what it depends on: a range, a length, the weight, a value of a
 * manner or a draw. `null` with the fault in the report.
 *
 * @param origin The moment in which it is written. Absent, it stands in none.
 */
export function plainNumber(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  value: Exclude<IAutoMovieStagingNumber, number>,
  origin?: IDrawOrigin,
  drawKey?: (path: AutoMovieGeometryRigReadingOperations.ReadingPath) => string | undefined,
): number | null {
  const { report, staging } = reading;
  const resolveOperand = (
    operand: IAutoMovieStagingNumber,
    path: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): number | null =>
    typeof operand === "number"
      ? operand
      : plainNumber(reading, entry, path, operand, origin, drawKey);
  switch (value.type) {
    case "shared": {
      const { id, number, pass } = value;
      const amount: number | null = readShared(
        reading, entry, segments, "number", id, number,
        (owner) => typeof number === "number"
          ? number
          : plainNumber(reading, owner, [...segments, "number"], number),
        pass,
      );
      if (amount !== null && value.positive &&
          !AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "number"], amount, { above: 0 }))
        return null;
      return amount;
    }
    case "sum":
      return evaluateSum(
        value as IAutoMovieNumberSum<IAutoMovieStagingNumber>,
        resolveOperand,
        segments,
      );
    case "range": {
      const use: IAutoMovieResolvedCoordinateUse | null = resolveCoordinate(
        reading,
        [...segments, "coordinate"],
        value.coordinate,
      );
      if (use === null) return null;
      const share: number | null = resolveOperand(
        value.share as IAutoMovieStagingNumber,
        [...segments, "share"],
      );
      if (share === null) return null;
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
        share * (most -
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
      if (from.type === "fixed" && to.type === "fixed" && from.body === to.body) {
        const share: number | null = resolveOperand(
          value.share as IAutoMovieStagingNumber,
          [...segments, "share"],
        );
        return share === null
          ? null
          : share * AutoMovieGeometryVector3.distance(restPlace(from), restPlace(to));
      }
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
      const length: number | null = resolveOperand(
        value.length,
        [...segments, "length"],
      );
      const fall: number = AutoMovieGeometryVector3.length(staging.gravity);
      if (
        length === null ||
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "length"], length, { above: 0, unit: "m" }) === false
      )
        return null;
      if (fall > 0) {
        const share: number | null = resolveOperand(
          value.share as IAutoMovieStagingNumber,
          [...segments, "share"],
        );
        return share === null
          ? null
          : share * Math.sqrt(value.as === "time" ? length / fall : length * fall);
      }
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
    case "drawn": {
      const key = value.key === undefined ? drawKey?.(segments) : undefined;
      return drawNumber(reading, entry, segments, key === undefined ? value : { ...value, key }, origin);
    }
  }

  function restPlace(
    { body, link, transform }: Extract<IAutoMovieResolvedFrame, { readonly type: "fixed" }>,
  ): IAutoMovieVector3 {
    return AutoMovieGeometryRigidTransform.preparePoint(restFrame(reading, body, link))(
      transform.position,
    );
  }

  function readTable(
    table: IAutoMovieNumberTable,
  ): number | null {
    const { by, otherwise } = table;
    const data = readTableRows(reading, table);
    const { rows } = data;
    if (!data.positions) {
      const positions = rows.map(({ at }) => at);
      // A refusal belongs to its field. Only a successful proof can be shared.
      if (!AutoMovieGeometryRigReadingOperations.checkRising(report, [...segments, "rows"], "at", positions, 1)) return null;
      data.positions = positions;
    }
    const { positions } = data;
    const manners: readonly IReadingEntry[] = findManners(
      reading,
      entry,
      (manner): boolean => valueOf(manner) !== undefined,
      numberBodyIds,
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
    let next = 0;
    let after = positions.length;
    while (next < after) {
      const middle = Math.floor((next + after) / 2);
      if (positions[middle]! >= at) after = middle;
      else next = middle + 1;
    }
    if (next === rows.length) return rows[rows.length - 1]!.value;
    if (next === 0) return rows[0]!.value;
    const low = { at: positions[next - 1]!, value: rows[next - 1]!.value };
    const high = { at: positions[next]!, value: rows[next]!.value };
    const step: number = ((at - low.at) / (high.at - low.at)) * (high.value - low.value);
    const result: number = low.value + step;
    if (
      origin && origin.moment.type !== "between" &&
      origin.moment.offset === table && at < high.at &&
      Math.abs(result) < Number.MAX_VALUE
    ) {
      // FastTwoSum recovers the signed error of the final addition exactly.
      const error: number = Math.abs(low.value) >= Math.abs(step)
        ? step - (result - low.value)
        : low.value - (result - step);
      if (error !== 0) {
        const other: number = AutoMovieGeometryMath.adjacentFloat64(result, error > 0);
        // Earlier subtractions, division and multiplication may also have
        // rounded. Compare the original weighted sum to the midpoint after
        // clearing its positive denominator, without rounding the products.
        if (
          other - result === 2 * error &&
          AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
            [2, high.at, low.value], [-2, at, low.value],
            [2, at, high.value], [-2, low.at, high.value],
            [-high.at, result], [-high.at, other],
            [low.at, result], [low.at, other],
          ]) === 0
        )
          (reading.offsetTies ??= new Map()).set(
            ownMomentKey(entry.address, segments.slice(0, -1).join(".")),
            other,
          );
      }
    }
    return result;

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
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind,
      segments: [...segments, field],
      expected,
      reason,
      fix,
    });
  }
}
