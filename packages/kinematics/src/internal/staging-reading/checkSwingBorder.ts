import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigJointBall, IAutoMovieVector3 } from "@automovie/interface";

import type { ISwingReach } from "../swing-border/ISwingReach";
import { swingReach } from "../swing-border/swingReach";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkDirection } from "./checkDirection";
import { checkNumber } from "./checkNumber";
import { checkRising } from "./checkRising";
import { squareTo } from "./squareTo";

/**
 * Test the measured border of a ball, and whether the swing at rest lies inside it.
 *
 * @param segments Path of the border.
 * @todo Take the last finding away when the pose solve, the reach, the report and the loose
 * joints read the border. Until then they bound the swing by the ranges of x and y.
 */
export function checkSwingBorder(report: IReadingReport, segments: ReadingPath, ball: IAutoMovieRigJointBall, border: IAutoMovieRigJointBall.IBorder): void {
  const { pole, from, rows } = border;
  const before: number = report.errors.length;
  const straight: boolean = [checkDirection(report, [...segments, "pole"], pole), checkDirection(report, [...segments, "from"], from)].every(Boolean);
  const lean: number = V.dot(pole, from);
  if (straight && Math.abs(lean) > UNIT_TOLERANCE) {
    const square: IAutoMovieVector3 | null = squareTo(from, pole);
    addFinding(report, {
      kind: "range",
      segments: [...segments, "from"],
      value: lean,
      expected: `A direction square to pole within ${UNIT_TOLERANCE}`,
      reason: `The cosine between pole and from is ${lean}.`,
      fix: "Take away from from its part along pole.",
      ...(square === null ? {} : { remedy: { at: [...segments, "from"], to: square } }),
    });
  }
  rows.forEach(({ at, most }, row: number): void => {
    checkNumber(report, [...segments, "rows", row, "at"], at, { least: 0, below: 360, unit: "deg" });
    checkNumber(report, [...segments, "rows", row, "most"], most, { above: 0, most: 180, unit: "deg" });
  });
  checkRising(report, [...segments, "rows"], "at", rows.map(({ at }): number => at), 1);
  if (report.errors.length === before) checkRest();
  addFinding(report, {
    told: true,
    kind: "uncalculated",
    segments,
    expected: "A ball without a measured border",
    reason: "The solve of a pose does not read the measured border of a ball yet. The swing is bounded by the ellipse through the ranges of x and y.",
    fix: "State the ranges of x and y that come nearest to the border.",
  });

  function checkRest(): void {
    const { angle, azimuth, most }: ISwingReach = swingReach(ball, border, ball.x.rest, ball.y.rest);
    // The stated directions are exact to this angle, and so is the angle between them.
    if (angle <= most + AutoMovieGeometryMath.degrees(UNIT_TOLERANCE)) return;
    addFinding(report, {
      kind: "range",
      segments: [...segments.slice(0, -1), "x", "rest"],
      value: [ball.x.rest, ball.y.rest],
      expected: `A swing at rest at most ${most} degrees from the pole of the border`,
      reason: `Both rest values together lie ${angle} degrees from it, at the azimuth ${azimuth}.`,
      fix: "State other rest values, or a wider border.",
      remedy: { at: segments },
    });
  }
}
