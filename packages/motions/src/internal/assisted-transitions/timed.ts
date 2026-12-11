import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCarriedLift,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { Instant } from "./Instant";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * The carry's phases inside its seconds: the lift (`take` when unstated), the
 * hold, and the set-down (none when unstated), each kept as stated.
 */
export function timed(
  context: IAutoMovieMotionHumanActionContext,
  params: { hold?: number } & IAutoMovieMotionHumanCarriedLift.IParams,
  take: number,
): IAutoMovieMotionHumanPhases<Instant> {
  const duration: number = HumanMotionBound.above(
    "hold",
    params.hold ?? 2,
    0,
    "s",
  );
  const lift: number = HumanMotionBound.least(
    "lift",
    params.lift ?? take,
    0,
    "s",
  );
  const setDown: number = HumanMotionBound.least(
    "setDown",
    params.setDown ?? 0,
    0,
    "s",
  );
  if (lift + setDown >= duration)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "lift",
      value: lift,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: Math.max(0, duration - setDown),
        unit: "s",
        open: "maximum",
      },
      reason: `the lift (${lift} s) and the set-down (${setDown} s) leave nothing of the carry's ${duration} s to hold`,
      fix: "shorten the lift or the set-down, or lengthen the carry",
    });
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: lift, fixed: true },
      { name: "held", length: duration - lift - setDown, fixed: true },
      { name: "setDown", length: setDown, fixed: true },
    ],
  });
}
