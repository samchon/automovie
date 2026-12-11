import type { IAutoMovieVector3 } from "@automovie/interface";
import { createHumanMotionAbort, createHumanMotionAborts, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** Refuse a group contact on its declaration axis. */
export function refuseHumanGroupContact(
  axis: string,
  value: unknown,
  reason: string,
  location?: IGroupContactLocation,
): HumanMotionAbort {
  const refusal = createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage each performer on a certifiable path with clear bodies and coincident sites through its contact windows",
  });
  if (location === undefined) return refusal;
  return createHumanMotionAborts([{
    refusal: refusal.locate({ performer: location.subject, act: "", instance: 0 }),
    time: location.time,
    point: location.point,
  }]);
}

/** The affected performer and the contact's measured world witness. */
interface IGroupContactLocation {
  subject: string;
  time: number;
  point: IAutoMovieVector3;
}
