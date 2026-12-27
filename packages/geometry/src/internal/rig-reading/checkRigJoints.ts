import type {
  IAutoMovieRigFreedom,
  IAutoMovieRigJointBall,
} from "@automovie/interface";

import { squareOf } from "../scalar-arithmetic/squareOf";
import { HALF_TURN } from "./HALF_TURN";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import { ROUNDING } from "./ROUNDING";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkBreaking } from "./checkBreaking";
import { checkCoordinateRings } from "./checkCoordinateRings";
import { checkDirection } from "./checkDirection";
import { checkFreedom } from "./checkFreedom";
import { checkNumber } from "./checkNumber";
import { checkRange } from "./checkRange";
import { checkRotation } from "./checkRotation";
import { checkSquare } from "./checkSquare";
import { checkSwingBorder } from "./checkSwingBorder";

/**
 * Test the frames, axes and freedoms of all joints.
 *
 * @returns For each coordinate the number of the one that narrows its range, -1 for none.
 */
export function checkRigJoints(
  layout: IRigLayout,
  report: IReadingReport,
): readonly number[] {
  const narrowed: number[] = layout.coordinates.map((): number => -1);
  const places: ReadingPath[] = [];
  layout.rig.joints?.forEach((
    { id, frame, motion, breaks },
    index: number,
  ): void => {
    checkBreaking(report, ["joints", index, "breaks"], breaks);
    const first: number = layout.numbers.get(id)?.[0] ?? -1;
    checkRotation(report, ["joints", index, "frame", "rotation"], frame.rotation);
    if (motion.type === "ball")
      checkBall(motion, ["joints", index, "motion"], first);
    else
      motion.axes.forEach((axis, number: number): void => {
        const segments: ReadingPath = ["joints", index, "motion", "axes", number];
        checkDirection(report, [...segments, "direction"], axis.direction);
        checkOne(segments, axis, first < 0 ? -1 : first + number);
      });
  });
  const needs: readonly (readonly number[])[] = narrowed.map(
    (one: number): readonly number[] => (one < 0 ? [] : [one]),
  );
  checkCoordinateRings(
    layout,
    report,
    needs,
    (coordinate: number): ReadingPath => [
      ...places[coordinate]!,
      "rangeBy",
      "coordinate",
    ],
    "their range",
  );
  return narrowed;

  function checkOne(
    segments: ReadingPath,
    freedom: IAutoMovieRigFreedom,
    coordinate: number,
  ): void {
    const other: number = checkFreedom(layout, report, segments, freedom);
    if (coordinate < 0) return;
    narrowed[coordinate] = other;
    places[coordinate] = segments;
  }

  function checkBall(
    ball: IAutoMovieRigJointBall,
    segments: ReadingPath,
    first: number,
  ): void {
    checkSquare(report, segments, ["axis", ball.axis], ["side", ball.side]);
    (["x", "y", "twist"] as const).forEach((name, axis: number): void =>
      checkOne([...segments, name], ball[name], first < 0 ? -1 : first + axis),
    );
    const parts: number[] = (["x", "y"] as const).map((name): number => {
      const { range, rest } = ball[name];
      if (range) {
        checkNumber(
          report,
          [...segments, name, "range", "least"],
          range.least,
          { least: -HALF_TURN, most: 0, unit: "deg" },
        );
        checkNumber(report, [...segments, name, "range", "most"], range.most, {
          least: 0,
          most: HALF_TURN,
          unit: "deg",
        });
      }
      return rest === 0
        ? 0
        : squareOf(
            rest / (rest < 0 ? (range?.least ?? -HALF_TURN) : (range?.most ?? HALF_TURN)),
          );
    });
    const swing: number = parts[0]! + parts[1]!;
    if (ball.border !== undefined)
      checkSwingBorder(report, [...segments, "border"], ball, ball.border);
    else if (Math.max(...parts) <= 1 && swing > 1 + ROUNDING)
      addFinding(report, {
        kind: "range",
        segments: [...segments, "x", "rest"],
        value: [ball.x.rest, ball.y.rest],
        expected: "A swing at rest inside the ellipse through the bounds of x and y",
        reason: `Both rest values together reach ${Math.sqrt(swing)} times the border.`,
        fix: "State smaller rest values or wider bounds.",
        remedy: {
          at: segments,
          to: { ...ball, x: { ...ball.x, rest: ball.x.rest / Math.sqrt(swing) }, y: { ...ball.y, rest: ball.y.rest / Math.sqrt(swing) } },
          note: "Both rest values are read as smaller in one ratio, on the border.",
        },
      });
    const seen: Map<string, number> = new Map<string, number>();
    ball.twistBySwing?.forEach(({ x, y, range }, row: number): void => {
      const place: ReadingPath = [...segments, "twistBySwing", row];
      if (checkRange(report, [...place, "range"], range) && ball.twist.range)
        for (const side of ["least", "most"] as const)
          checkNumber(report, [...place, "range", side], range[side], ball.twist.range);
      const first: number | undefined = seen.get(`${x} ${y}`);
      seen.set(`${x} ${y}`, first ?? row);
      if (first !== undefined)
        addFinding(report, {
          kind: "duplicate",
          segments: place,
          value: [x, y],
          expected: "One row for each swing",
          reason: `Row ${first} already states the twist at this swing.`,
          fix: "Remove one of both rows.",
        });
    });
  }
}
