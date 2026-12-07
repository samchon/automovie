import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import type { IJudgedInterval as IHumanPhysicsJudgedInterval } from "./IJudgedInterval";

/**
 * The parts of the placed span that can contribute to a balance audit.
 * `judged` still checks the precise weight at the individual sample.
 */
export function intervals(
  span: IAutoMovieMotionHumanAuditMotion.ISpan,
): IHumanPhysicsJudgedInterval[] {
  const physical:
    | IAutoMovieMotionHumanActionPlan.IPhysicalWindow
    | null
    | undefined =
    span.plan.physical === true ? span.plan.physicalWindow : null;
  const balance: IAutoMovieMotionHumanBalance.Window | undefined =
    span.plan.balanceWindow;
  if (span.physical === false) return [];
  if (span.physical === true || physical === undefined)
    return [{ start: span.entryTime, end: span.end }];
  const result: IHumanPhysicsJudgedInterval[] = [];
  for (const local of [physical, balance?.phase ?? balance]) {
    if (local === null || local === undefined) continue;
    const start: number = Math.max(span.entryTime, span.offset + local.start);
    const end: number = Math.min(span.end, span.offset + local.end);
    if (start <= end) result.push({ start, end });
  }
  return result;
}
