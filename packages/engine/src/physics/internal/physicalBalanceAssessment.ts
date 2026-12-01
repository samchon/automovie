import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import { AutoMovieEnginePhysicalStanceSupport } from "../AutoMovieEnginePhysicalStanceSupport";
import { physicalBalanceOutline } from "./physicalBalanceOutline";

/*
 * One capture-point assessment's shared state
 * (`AutoMovieEnginePhysicalBalance.assess`): the readings it was asked about, the
 * capture point and its rate, the support's centroid and the capture point's
 * direction from it, and the swing's timing; with the support outline, timing
 * and convergence rules its steps share.
 */
export namespace physicalBalanceAssessment {
  /*
   * The most passes the step's place and time take to agree.
   */
  export const PASSES: number = 20;

  /*
   * The step target's change, metres, below which its place and time agree.
   */
  export const SETTLED: number = 1e-4;

  export const MINIMUM_JERK: number = (10 * Math.sqrt(3)) / 3;
  export const CLEARANCE: number = 32;
  export const MINIMUM_SWING: number = 0.3;

  export function duration(
    distance: number,
    height: number,
    acceleration: number,
  ): number {
    return Math.max(
      MINIMUM_SWING,
      Math.sqrt(
        Math.max(MINIMUM_JERK * distance, CLEARANCE * height) / acceleration,
      ),
    );
  }

  export function held(
    scope: Pick<AutoMovieEnginePhysicalBalance.IAssessment, "inset">,
    outline: IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return scope.inset > 0
      ? AutoMovieEnginePhysicalStanceSupport.shrink(outline, scope.inset)
      : outline;
  }

  export function swing(
    scope: AutoMovieEnginePhysicalBalance.IAssessment,
    distance: number,
  ): number {
    return scope.timing
      ? duration(distance, scope.timing.height, scope.timing.acceleration)
      : (scope.input.swingSeconds ?? 0);
  }

  export function until(
    scope: AutoMovieEnginePhysicalBalance.IAssessment,
    distance: number,
  ): number {
    return Math.max(
      0,
      (scope.timing?.ramp ?? 0) +
        swing(scope, distance) +
        (scope.timing?.landing ?? 0) -
        scope.spent,
    );
  }

  export function diverge(
    capture: IAutoMovieVector3,
    polygon: readonly IAutoMovieVector3[],
    elapsed: number,
  ): IAutoMovieVector3 {
    if (polygon.length === 0 || elapsed <= 0) return { ...capture };
    const pressure: IAutoMovieVector3 = physicalBalanceOutline.nearest(
      polygon,
      capture,
    );
    const growth: number = Math.exp(elapsed);
    return {
      x: pressure.x + (capture.x - pressure.x) * growth,
      y: capture.y,
      z: pressure.z + (capture.z - pressure.z) * growth,
    };
  }
}
