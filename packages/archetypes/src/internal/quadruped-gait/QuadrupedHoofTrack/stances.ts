import type { IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";
import type { IPreparedStride } from "../QuadrupedStridePlan";

import type { Crossing } from "./Crossing";
import type { IStance } from "./IStance";
import { onward } from "./onward";
import type { ICross } from "./ICross";

/**
 * Read a stance from the admitted trajectory and its gait clock.
 */
export function stances(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  timeAt: (phase: number) => number,
  body?: (
    state: AutoMovieArchetypeTrajectory.IState,
    t: number,
    fore: boolean,
  ) => IAutoMovieTransform,
  crossing?: Crossing,
): (
  phase: number,
  stride: IPreparedStride,
  fore: boolean,
) => IStance {
  return (
    phase: number,
    stride: IPreparedStride,
    fore: boolean,
  ): IStance => {
    const t: number = timeAt(phase);
    const route: AutoMovieArchetypeTrajectory.IState = onward(plan, t);
    const timing: AutoMovieArchetypeQuadrupedGait.ITiming = stride.timing(t);
    const observed: number = fore
      ? timing.duty
      : (timing.hindDuty ?? timing.duty);
    const duty: number = stride.reinBack ? Math.max(0.5, observed) : observed;
    const release: number = timeAt(phase + duty);
    const released: AutoMovieArchetypeTrajectory.IState = onward(
      plan,
      release,
    );
    const travel: number = released.progress - route.progress;
    if (body === undefined)
      return { duty, touchdown: t, release, landed: route, travel };
    const across: ICross | undefined = crossing?.(t, release, travel, fore);
    return {
      duty,
      touchdown: t,
      release,
      landed: { ...route, placement: body(route, t, fore) },
      travel,
      lifted: body(released, release, fore),
      ...(across === undefined ? {} : { across }),
    };
  };
}
