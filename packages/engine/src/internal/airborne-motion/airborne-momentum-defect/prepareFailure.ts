import type { IAutoMovieIntegrateAirborneRotation, IAutoMovieVector3, IAutoMoviePrincipalTensorFrame } from "@automovie/interface";
import type { AutoMovieEngineMotionTrajectoryFailure } from "../../../motion/AutoMovieEngineMotionTrajectoryFailure";

import type { MomentumTolerance } from "./MomentumTolerance";
import type { IFailureContext as IAirborneMomentumDefectFailureContext } from "./IFailureContext";
import { physicalScale } from "./physicalScale";

/**
 * Add bounded physical snapshots to the same owned, extensible trajectory
 * error. Flat numeric tuples remain visible to ordinary error inspection. The
 * message also carries the complete numeric context when a reporter truncates
 * nested properties. Error identity, stack and rejection survive. Read the
 * unresolved interval's start, rejected endpoint and failed physical probe;
 * the pure history answers each again, and secondary failures are
 * recorded. Neither the original rejection nor any successful numerical path
 * changes.
 */
export function prepareFailure(
  history: IAutoMovieIntegrateAirborneRotation.IHistory,
  momentum: IAutoMovieVector3,
  tolerance: MomentumTolerance | undefined,
): (
  error: AutoMovieEngineMotionTrajectoryFailure,
) => AutoMovieEngineMotionTrajectoryFailure & IAirborneMomentumDefectFailureContext {
  const target: IAutoMovieVector3 = {
    x: momentum.x,
    y: momentum.y,
    z: momentum.z,
  };
  const budget: MomentumTolerance | undefined =
    tolerance === undefined
      ? undefined
      : { relative: tolerance.relative, absolute: tolerance.absolute };
  const momentumScale: number | null =
    budget === undefined
      ? null
      : physicalScale(target, budget.relative, budget.absolute);
  return (
    error: AutoMovieEngineMotionTrajectoryFailure,
  ): AutoMovieEngineMotionTrajectoryFailure & IAirborneMomentumDefectFailureContext => {
    const startRate: NonNullable<
      AutoMovieEngineMotionTrajectoryFailure["rejection"]
    >["start"] = error.rejection?.start;
    const endRate: NonNullable<
      AutoMovieEngineMotionTrajectoryFailure["rejection"]
    >["end"] = error.rejection?.end;
    const probe: NonNullable<
      AutoMovieEngineMotionTrajectoryFailure["rejection"]
    >["probe"] = error.rejection?.probe;
    const trialEnd: number | null =
      error.rejection === undefined
        ? null
        : error.time + error.rejection.step;
    const context: IAirborneMomentumDefectFailureContext = {
      targetMomentum: [target.x, target.y, target.z],
      momentumBudget:
        budget === undefined ? null : [budget.relative, budget.absolute],
      momentumScale,
      startPrincipalMoments: null,
      startPrincipalRotation: null,
      startRelativeMomentum: null,
      startHistoryError: null,
      startOrientation:
        startRate === undefined
          ? null
          : [startRate.q.x, startRate.q.y, startRate.q.z, startRate.q.w],
      startBodyRate:
        startRate === undefined
          ? null
          : [startRate.w.x, startRate.w.y, startRate.w.z],
      trialEndTime: trialEnd,
      endPrincipalMoments: null,
      endPrincipalRotation: null,
      endRelativeMomentum: null,
      endHistoryError: null,
      endOrientation:
        endRate === undefined
          ? null
          : [endRate.q.x, endRate.q.y, endRate.q.z, endRate.q.w],
      endBodyRate:
        endRate === undefined ? null : [endRate.w.x, endRate.w.y, endRate.w.z],
      failedProbeTime: probe?.time ?? null,
      principalMoments: null,
      principalRotation: null,
      relativeMomentum: null,
      denseOrientation:
        probe === undefined
          ? null
          : [probe.q.x, probe.q.y, probe.q.z, probe.q.w],
      denseBodyRate:
        probe === undefined ? null : [probe.w.x, probe.w.y, probe.w.z],
      historyError: null,
    };
    try {
      const start: IAutoMovieIntegrateAirborneRotation.IInstant = history(
        error.time,
      );
      const { moments, rotation }: IAutoMoviePrincipalTensorFrame = start.inertia;
      context.startPrincipalMoments = [moments.x, moments.y, moments.z];
      context.startPrincipalRotation = [
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      ];
      context.startRelativeMomentum = [
        start.relative.x,
        start.relative.y,
        start.relative.z,
      ];
    } catch (problem) {
      context.startHistoryError =
        problem instanceof Error
          ? problem.message
          : "History query threw a non-Error value";
    }
    if (trialEnd !== null) {
      try {
        const end: IAutoMovieIntegrateAirborneRotation.IInstant =
          history(trialEnd);
        const { moments, rotation }: IAutoMoviePrincipalTensorFrame = end.inertia;
        context.endPrincipalMoments = [moments.x, moments.y, moments.z];
        context.endPrincipalRotation = [
          rotation.x,
          rotation.y,
          rotation.z,
          rotation.w,
        ];
        context.endRelativeMomentum = [
          end.relative.x,
          end.relative.y,
          end.relative.z,
        ];
      } catch (problem) {
        context.endHistoryError =
          problem instanceof Error
            ? problem.message
            : "History query threw a non-Error value";
      }
    }
    if (probe !== undefined) {
      try {
        const instant: IAutoMovieIntegrateAirborneRotation.IInstant = history(
          probe.time,
        );
        const { moments, rotation }: IAutoMoviePrincipalTensorFrame = instant.inertia;
        context.principalMoments = [moments.x, moments.y, moments.z];
        context.principalRotation = [
          rotation.x,
          rotation.y,
          rotation.z,
          rotation.w,
        ];
        context.relativeMomentum = [
          instant.relative.x,
          instant.relative.y,
          instant.relative.z,
        ];
      } catch (problem) {
        context.historyError =
          problem instanceof Error
            ? problem.message
            : "History query threw a non-Error value";
      }
    }
    error.message += `; airborne ${JSON.stringify(context)}`;
    return Object.assign(error, context);
  };
}
