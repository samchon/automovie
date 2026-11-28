import type {
  IAutoMoviePhysicalBalance,
  IAutoMovieVector3,
} from "@automovie/interface";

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
   * The assessment's shared state.
   */
  export interface IAssessment {
    /*
     * The readings and limits assessed.
     */
    input: IAutoMoviePhysicalBalance.IAssessInput;

    /*
     * The pendulum's rate, per second.
     */
    omega: number;

    /*
     * The capture point, on the floor.
     */
    capturePoint: IAutoMovieVector3;

    /*
     * The margin the stance holds its centre of pressure inside, metres.
     */
    inset: number;

    /*
     * The assessment before any step is chosen.
     */
    result: IAutoMoviePhysicalBalance.IResult;

    /*
     * The supports' centroid.
     */
    centroid: IAutoMovieVector3;

    /*
     * The capture point's horizontal offset from the centroid.
     */
    direction: IAutoMovieVector3;

    /*
     * The offset's squared length.
     */
    denominator: number;

    /*
     * The swing's timing, when its bounds are valid.
     */
    timing: IAutoMoviePhysicalBalance.IAssessInput["swing"];

    /*
     * What a swing under way has spent, seconds.
     */
    spent: number;
  }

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
    scope: Pick<IAssessment, "inset">,
    outline: IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return scope.inset > 0
      ? AutoMovieEnginePhysicalStanceSupport.shrink(outline, scope.inset)
      : outline;
  }

  export function swing(scope: IAssessment, distance: number): number {
    return scope.timing
      ? duration(distance, scope.timing.height, scope.timing.acceleration)
      : (scope.input.swingSeconds ?? 0);
  }

  export function until(scope: IAssessment, distance: number): number {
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
