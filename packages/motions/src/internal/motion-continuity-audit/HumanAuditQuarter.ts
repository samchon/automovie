import type { IAutoMovieMotionHumanAuditMeasure } from "@automovie/interface";

import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";
import type { IHumanAuditQuarterStepping } from "./IHumanAuditQuarterStepping";

export type HumanAuditQuarter = (
  start: number,
  end: number,
  first: IHumanAuditJointPoints,
  last: IHumanAuditJointPoints,
  level: number,
  parent?: IHumanAuditQuarterStepping,
) => IAutoMovieMotionHumanAuditMeasure;
