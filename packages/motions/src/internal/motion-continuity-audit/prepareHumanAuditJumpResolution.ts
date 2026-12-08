import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
} from "@automovie/interface";

import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";
import { prepareHumanAuditJointPoints } from "./prepareHumanAuditJointPoints";
import { prepareHumanAuditQuarter } from "./prepareHumanAuditQuarter";

/** Bind a discontinuity reader for an arbitrary film interval. */
export function prepareHumanAuditJumpResolution(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  limit: number,
): (start: number, end: number) => IAutoMovieMotionHumanAuditMeasure {
  const points: (t: number) => IHumanAuditJointPoints = prepareHumanAuditJointPoints(
    motion,
    subject,
  );
  const quarter: ReturnType<typeof prepareHumanAuditQuarter> = prepareHumanAuditQuarter(
    points,
    limit,
  );
  return (start: number, end: number): IAutoMovieMotionHumanAuditMeasure =>
    quarter(start, end, points(start), points(end), 0);
}
