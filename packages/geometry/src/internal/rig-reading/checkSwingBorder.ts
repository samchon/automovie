import type { IAutoMovieRigJointBall } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ISwingShare } from "../rig-room/ISwingShare";
import { swingOf } from "../rig-room/swingOf";
import { HALF_TURN } from "./HALF_TURN";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { checkRising } from "./checkRising";
import { checkSquare } from "./checkSquare";

/**
 * Test the measured border of a ball, and whether the swing at rest lies inside it.
 *
 * @param segments Path of the border.
 */
export function checkSwingBorder(
  report: IReadingReport,
  segments: ReadingPath,
  ball: IAutoMovieRigJointBall,
  border: IAutoMovieRigJointBall.IBorder,
): void {
  const { pole, from, rows } = border;
  const before: number = report.errors.length;
  checkSquare(report, segments, ["pole", pole], ["from", from]);
  rows.forEach(({ at, most }, row: number): void => {
    checkNumber(report, [...segments, "rows", row, "at"], at, {
      least: 0,
      below: 360,
      unit: "deg",
    });
    checkNumber(report, [...segments, "rows", row, "most"], most, {
      above: 0,
      most: HALF_TURN,
      unit: "deg",
    });
  });
  checkRising(
    report,
    [...segments, "rows"],
    "at",
    rows.map(({ at }): number => at),
    1,
  );
  if (report.errors.length === before) checkRest();

  function checkRest(): void {
    const { angle, azimuth, share }: ISwingShare = swingOf(
      ball,
      { x: { least: 0, most: 0 }, y: { least: 0, most: 0 } },
      ball.x.rest,
      ball.y.rest,
    );
    if (share <= 1) return;
    const most: number = angle / share;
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
