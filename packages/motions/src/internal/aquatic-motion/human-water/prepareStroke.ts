import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreMotionTrajectory,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { ZERO } from "../../reference-frames/ZERO";
import type { ISegment } from "./ISegment";
import type { IStrokeKnot } from "./IStrokeKnot";
import { prepareSegments } from "./prepareSegments";
import { prepareStrokeRate } from "./prepareStrokeRate";

/**
 * Integrate heading travel over the prescribed stroke in local seconds.
 *
 * Sample each segment's position and immersed drag on the engine's fixed
 * integration clock, whose step is `AutoMovieCoreMotionTrajectory.
 * integrateMotionTrajectoryStep()` (1/60 s, `MOTION_TRAJECTORY_INTEGRATION_
 * STEP.ts`, admitted as RK4 error far below a millimetre for planned
 * motions). Difference the positions at internal knots and hold zero
 * prescribed velocity at either end. Interpolate both quantities during
 * integration. The prescribed-segment whole-body swimming model is Nakashima,
 * Satou and Miura (2007), Journal of Fluid Science and Technology 2(1):56-67;
 * this solve keeps only the heading component of segment drag, with the same
 * quadratic law `rowingphysics` uses (`drag_eq`, constantdrag=1).
 *
 * @see https://doi.org/10.1299/jfst.2.56
 */
export function prepareStroke(
  body: IAutoMovieMotionHumanBody,
  water: IAutoMovieMotionHumanWater,
): (
  stroke: IAutoMovieMotionHumanWater.IStroke,
) => IStrokeResult {
  const segments: readonly ISegment[] = prepareSegments(body, water);
  const inverseMass: number = 1 / body.profile.mass;
  return ({
    duration,
    direction,
    bonesAt,
  }: IAutoMovieMotionHumanWater.IStroke): IStrokeResult => {
    // At half the least positive step, the midpoint rounds to zero.
    const clock: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "duration",
      duration,
      {
        kind: "range",
        minimum: Number.MIN_VALUE,
        maximum: Number.MAX_VALUE,
        open: "minimum",
        unit: "s",
      },
    );
    if (!clock.success) return clock;
    const step: number = AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
    let times: readonly number[];
    try {
      times = AutoMovieCoreMotionSampling.prepareWindowSampleTimes(
        0,
        clock.value,
        1 / step,
      );
    } catch {
      return refuseHumanMotion({
        kind: "parameter",
        axis: "duration",
        value: duration,
        reason: `the stroke duration ${duration} s needs more sample instants than a finite sample window can hold`,
        fix: "use a shorter stroke duration",
      });
    }
    const centres: readonly (readonly IAutoMovieVector3[])[] = times.map(
      (time: number): readonly IAutoMovieVector3[] => {
        const bones: IAutoMovieResolvedBones = bonesAt(time);
        return segments.map((segment: ISegment): IAutoMovieVector3 =>
          segment.centreAt(bones),
        );
      },
    );
    const knots: readonly (readonly IStrokeKnot[])[] = centres.map(
      (
        positions: readonly IAutoMovieVector3[],
        k: number,
      ): readonly IStrokeKnot[] => {
        const first: readonly IAutoMovieVector3[] | undefined =
          centres[k - 1];
        const last: readonly IAutoMovieVector3[] | undefined = centres[k + 1];
        const inverseSpan: number =
          first === undefined || last === undefined
            ? 0
            : 1 / (times[k + 1]! - times[k - 1]!);
        return positions.map(
          (centre: IAutoMovieVector3, i: number): IStrokeKnot => ({
            velocity:
              first === undefined || last === undefined
                ? ZERO
                : AutoMovieCoreVector3.scale(
                    AutoMovieCoreVector3.subtract(last[i]!, first[i]!),
                    inverseSpan,
                  ),
            resistance:
              -AutoMovieCoreVector3.dot(
                segments[i]!.resolve({ centre, velocity: direction }).drag,
                direction,
              ) * inverseMass,
          }),
        );
      },
    );
    const readRate: IAutoMovieIntegrateMotionTrajectory.IProps["f"] =
      prepareStrokeRate(times, knots, direction);
    const integrated: IAutoMovieResult.ISuccess<
      IAutoMovieIntegrateMotionTrajectory.ITrajectory,
      IAutoMovieTrajectoryIntegrationError
    > = AutoMovieCoreMotionTrajectory.integrateMotionTrajectory({
      x0: [0, 0],
      start: 0,
      end: duration,
      h: step,
      f: readRate,
    });
    const warnings: IAutoMovieMotionError[] = (integrated.warnings ?? []).map(
      (source): IAutoMovieMotionError =>
        toHumanMotionError(
          {
            kind: "reach",
            axis: "stroke",
            value: source.time,
            reason: source.reason,
            fix: source.fix,
            source,
          },
          undefined,
          undefined,
          source.severity,
        ),
    );
    return {
      success: true,
      value: integrated.value,
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  };
}

type IStrokeResult = IAutoMovieResult<IAutoMovieIntegrateMotionTrajectory.ITrajectory, IAutoMovieMotionError, null>;
