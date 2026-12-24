import type {
  IAutoMovieRigFactor,
  IAutoMovieRigFreedom,
  IAutoMovieRigPassive,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { checkRange } from "./checkRange";
import { checkRising } from "./checkRising";
import { findRigCoordinate } from "./findRigCoordinate";

/**
 * Test what one coordinate of a joint may do and what it costs.
 *
 * @returns Number of the coordinate that narrows its range, -1 for none.
 */
export function checkFreedom(
  layout: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  freedom: IAutoMovieRigFreedom,
): number {
  let other: number | null = null;
  const { range, rangeBy, rest, comfort, strength } = freedom;
  if (range && checkRange(report, [...segments, "range"], range))
    checkNumber(report, [...segments, "rest"], rest, range);
  if (rangeBy) {
    const rows: ReadingPath = [...segments, "rangeBy", "rows"];
    const rising: boolean = checkRising(
      report,
      rows,
      "at",
      rangeBy.rows.map(({ at }): number => at),
      2,
    );
    let sound: boolean = rising;
    rangeBy.rows.forEach((row, index: number): void => {
      if (checkRange(report, [...rows, index], row) === false) sound = false;
      else if (range)
        for (const side of ["least", "most"] as const)
          if (
            checkNumber(report, [...rows, index, side], row[side], range) === false
          )
            sound = false;
    });
    other =
      findRigCoordinate(layout, report, [...segments, "rangeBy", "coordinate"], rangeBy.coordinate);
    if (other !== null && sound) {
      const at: number = layout.coordinates[other]!.rest;
      const next: number = rangeBy.rows.findIndex(
        (row): boolean => row.at >= at,
      );
      const high = rangeBy.rows[next < 0 ? rangeBy.rows.length - 1 : next]!;
      const low = next <= 0 ? high : rangeBy.rows[next - 1]!;
      const part: number = low === high
        ? 0
        : (at - low.at) / (high.at - low.at);
      const [least, most] = [
        low.least + part * (high.least - low.least),
        low.most + part * (high.most - low.most),
      ];
      const inside: boolean = rest >= least && rest <= most;
      if (inside === false)
        addFinding(report, {
          kind: "range",
          segments: [...segments, "rest"],
          value: rest,
          expected: `A value from ${least} to ${most}, the range while "${rangeBy.coordinate.of}" is at rest`,
          reason: "The rest value lies outside of the range that holds at rest.",
          fix: "State a rest value that the joint can have, or the pose at rest is moved by the first solve.",
          feasible: { kind: "range", minimum: least, maximum: most, unit: "" },
          warning: true,
        });
    }
  }
  if (comfort?.type === "square")
    for (const side of ["below", "above"] as const)
      checkNumber(report, [...segments, "comfort", side], comfort[side], { least: 0 });
  if (comfort?.type === "rows") {
    const rows: ReadingPath = [...segments, "comfort", "rows"];
    const { rows: slopes } = comfort;
    if (checkRising(
      report,
      rows,
      "at",
      slopes.map(({ at }): number => at),
      2,
    )) {
      const falls: number = slopes.findIndex(
        ({ slope }, index: number): boolean => index > 0 && slope < slopes[index - 1]!.slope,
      );
      const [first, second] = slopes;
      const [last, before] = [
        slopes[slopes.length - 1]!,
        slopes[slopes.length - 2]!,
      ];
      const meets: boolean = (first!.slope <= 0 ||
        second!.slope > first!.slope) &&
        (last.slope >= 0 ||
        last.slope > before.slope);
      if (falls >= 0 || meets === false)
        addFinding(report, {
          kind: "range",
          segments: falls >= 0 ? [...rows, falls, "slope"] : rows,
          value: falls >= 0 ? slopes[falls]!.slope : null,
          expected: "A slope that never falls and is 0 at one place",
          reason: falls >= 0 ? "The slope falls, so the cost has more than one valley." : "The slope is 0 nowhere, so the body would like the joint best at infinity.",
          fix: "State slopes that rise through 0 where the body likes the joint best.",
        });
    }
  }
  for (const field of ["stiffness", "damping", "friction"] as const)
    checkNumber(report, [...segments, field], freedom[field], { least: 0 });
  for (const field of ["byValue", "bySpeed"] as const) {
    const rows: readonly IAutoMovieRigPassive.IRow[] | undefined = freedom.passive?.[field];
    if (rows !== undefined)
      checkRising(
        report,
        [...segments, "passive", field],
        "at",
        rows.map(({ at }): number => at),
        2,
      );
  }
  for (const field of ["speed", "acceleration"] as const)
    checkNumber(report, [...segments, field], freedom[field], { above: 0 });
  if (strength)
    for (const direction of ["raising", "lowering"] as const) {
      const place: ReadingPath = [...segments, "strength", direction];
      for (const field of ["most", "braking"] as const)
        checkNumber(report, [...place, field], strength[direction][field], { least: 0 });
      for (const field of ["byValue", "bySpeed"] as const) {
        const rows: readonly IAutoMovieRigFactor[] | undefined = strength[direction][field];
        if (rows === undefined) continue;
        checkRising(
          report,
          [...place, field],
          "at",
          rows.map(({ at }): number => at),
          1,
        );
        rows.forEach(({ factor }, index: number): void => {
          checkNumber(report, [...place, field, index, "factor"], factor, {
            least: 0,
          });
        });
      }
    }
  return other ?? -1;
}
