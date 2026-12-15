import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedHoofTrackCross } from "./IQuadrupedHoofTrackCross";
import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";
import type { IQuadrupedStridePlanPreparedStride } from "./IQuadrupedStridePlanPreparedStride";
import type { QuadrupedHoofTrackCrossing } from "./QuadrupedHoofTrackCrossing";
import { onwardQuadrupedHoofTrack } from "./onwardQuadrupedHoofTrack";

/**
 * Read a stance from the admitted trajectory and its gait clock.
 */
export function stancesQuadrupedHoofTrack(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  timeAt: (phase: number) => number,
  body?: (
    state: AutoMovieArchetypeTrajectory.IState,
    t: number,
    fore: boolean,
  ) => IAutoMovieTransform,
  crossing?: QuadrupedHoofTrackCrossing,
): (
  phase: number,
  stride: IQuadrupedStridePlanPreparedStride,
  fore: boolean,
) => IQuadrupedHoofTrackStance {
  return (
    phase: number,
    stride: IQuadrupedStridePlanPreparedStride,
    fore: boolean,
  ): IQuadrupedHoofTrackStance => {
    const t: number = timeAt(phase);
    const route: AutoMovieArchetypeTrajectory.IState = onwardQuadrupedHoofTrack(
      plan,
      t,
    );
    const timing: AutoMovieArchetypeQuadrupedGait.ITiming = stride.timing(t);
    const observed: number = fore
      ? timing.duty
      : (timing.hindDuty ?? timing.duty);
    const duty: number = stride.reinBack ? Math.max(0.5, observed) : observed;
    const release: number = timeAt(phase + duty);
    const released: AutoMovieArchetypeTrajectory.IState = onwardQuadrupedHoofTrack(
      plan,
      release,
    );
    const travel: number = released.progress - route.progress;
    if (body === undefined)
      return { duty, touchdown: t, release, landed: route, travel };
    const across: IQuadrupedHoofTrackCross | undefined = crossing?.(
      t,
      release,
      travel,
      fore,
    );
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
