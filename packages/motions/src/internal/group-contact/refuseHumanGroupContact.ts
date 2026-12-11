import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "../human-refusal-diagnostics/HumanMotionRefusals";

/** Refuse a group contact on its declaration axis. */
export function refuseHumanGroupContact(
  axis: string,
  value: unknown,
  reason: string,
  location?: { subject: string; time: number; point: IAutoMovieVector3 },
): AutoMovieMotionHumanRefusal {
  const refusal = new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage each performer on a certifiable path with clear bodies and coincident sites through its contact windows",
  });
  if (location === undefined) return refusal;
  return new HumanMotionRefusals([{
    refusal: refusal.locate({ performer: location.subject, act: "", instance: 0 }),
    time: location.time,
    point: location.point,
  }]);
}
