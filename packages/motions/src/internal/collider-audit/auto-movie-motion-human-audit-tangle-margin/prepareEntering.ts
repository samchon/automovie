import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { Due as AutoMovieMotionHumanAuditTangleMarginDue } from "./Due";
import type { EnteringFrame as AutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./EnteringFrame";
import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "./IReading";
import { prepareEnteringFrame } from "./prepareEnteringFrame";
import { prepareEnteringReadings } from "./prepareEnteringReadings";

/**
 * Every segment of one placed body that passes into a segment of another, at
 * its full depth: the reading of `AutoMovieMotionHumanAuditTangle.across` on
 * segments already placed.
 *
 * A caller that certifies pairs across the instants of a motion
 * (`AutoMovieMotionHumanAuditPartner`) passes `due`
 * (`prepareEnteringReadings`).
 * Parameter m: The model of the body whose probes are read.
 * Parameter o: The model of the body they are read against.
 * Returns: The reader on the two bodies' placed segments, with the gate of the
 * pairs, every pair within reach read when absent: the pairs, `a` of the
 * first body in `b` of the other, with `seconds` zero.
 */
export function prepareEntering(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  o: IAutoMovieMotionHumanAuditTangleModel.IModel,
): (
  mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  due?: AutoMovieMotionHumanAuditTangleMarginDue,
) => IAutoMovieMotionHumanAuditTangle.IPair[] {
  const frame: AutoMovieMotionHumanAuditTangleMarginEnteringFrame = prepareEnteringFrame(
    m,
  );
  const other: AutoMovieMotionHumanAuditTangleMarginEnteringFrame = prepareEnteringFrame(
    o,
  );
  const readings: (
    from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
    to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
    due?: AutoMovieMotionHumanAuditTangleMarginDue,
  ) => IAutoMovieMotionHumanAuditTangleMarginReading[] = prepareEnteringReadings(
    m,
    o,
  );
  return (
    mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    due?: AutoMovieMotionHumanAuditTangleMarginDue,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
    readings(frame(mine), other(theirs), due).flatMap(
      (
        { pair }: IAutoMovieMotionHumanAuditTangleMarginReading,
      ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
        pair === undefined ? [] : [pair],
    );
}
