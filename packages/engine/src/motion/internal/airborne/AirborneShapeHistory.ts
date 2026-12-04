import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMomentum,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsTypes } from "../../../kinematics/AutoMovieEngineKinematicsTypes";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { AirborneShapeInertia } from "../../../internal/airborne-motion/AirborneShapeInertia";
import { AirborneShapeReduction } from "./AirborneShapeReduction";
import type { IAirborneNativeHistory } from "../../../internal/airborne-motion/IAirborneNativeHistory";
import type { IAirborneOwnedInstant } from "../../../internal/airborne-motion/IAirborneOwnedInstant";

/*
 * What a rated history's producer returns.
 */
export namespace AirborneShapeHistory {
  /*
   * Actual simultaneous common-frame bone-origin metres/second and angular
   * radians/second, derived for these exact current bones. Undefined or missing
   * mass-bearing rates retain the original stencil; supplied invalid numbers
   * retain physical admission failure. No whole-curve invariant or derivative
   * truth is inferred from callback identity.
   */
  export type IRates = (
    t: number,
    bones: IAutoMovieResolvedBones,
  ) =>
    | readonly (
        | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
        | undefined
      )[]
    | undefined;

  /*
   * Reduce pure root-frame shapes to exact-time inertia and relative momentum.
   *
   * Difference is the existing central half-interval in seconds. A span moves its
   * stencil inside the flight and preserves the quadratic one-sided correction at
   * either boundary, whose two fixed stencils are read at preparation. The model
   * and pure shape stay unchanged while the history is read. An explicit
   * instantaneous-rate producer receives the same current bones; complete
   * mass-bearing rates use the shared centroidal reducer, while an unavailable or
   * incomplete declaration preserves the original stencil. Its neighbors supply
   * posed mass parts, with each distinct shape time resolved once per evaluation.
   */
  export function prepareAirborneShapeHistory(
    model: AirborneShapeReduction.MassInput,
    shape: (t: number) => IAutoMovieResolvedBones,
    difference: number,
    span?: IAirborneShapeHistorySpan,
    analytic?: AirborneShapeHistory.IRates,
  ): IAirborneNativeHistory {
    const delta: number =
      span === undefined
        ? difference
        : Math.min(difference, (span.end - span.start) / 2);
    const stencil: IAirborneShapeHistoryStencil | undefined =
      span === undefined
        ? undefined
        : {
            start: span.start,
            end: span.end,
            lower: span.start + delta,
            upper: span.end - delta,
          };
    // The mass snapshot and its reductions are selected together
    // (`AirborneShapeReduction`); its admission keeps the original zero refusal
    // before rate or stencil callbacks.
    const {
      pose,
      between: interval,
      tensor,
      admit,
      bones: required,
      rates: momentumRates,
    }: AirborneShapeReduction.IReduction = AirborneShapeReduction.prepareAirborneShapeReduction(
      model,
    );
    const requiredIndexes: readonly number[] = required.map(
      (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
    );

    function prepareMomentum(
      nodes: Map<number, AutoMovieEngineKinematics.IPosedBody>,
    ): IMomentum {
      function read(t: number): AutoMovieEngineKinematics.IPosedBody {
        const existing: AutoMovieEngineKinematics.IPosedBody | undefined =
          nodes.get(t);
        if (existing !== undefined) return existing;
        const node: AutoMovieEngineKinematics.IPosedBody = pose(shape(t));
        nodes.set(t, node);
        return node;
      }
      return (start: number, end: number): IAutoMovieVector3 =>
        interval(read(start), read(end), end - start).angular;
    }

    function boundaryAt(
      centre: number,
      a: number,
      b: number,
      momentum: IMomentum,
    ): IAirborneShapeHistoryBoundary {
      return {
        central: momentum(a, b),
        change: AutoMovieEngineVector3.subtract(
          momentum(centre, b),
          momentum(a, centre),
        ),
      };
    }

    let lower: IAirborneShapeHistoryBoundary | undefined;
    let upper: IAirborneShapeHistoryBoundary | undefined;
    if (stencil !== undefined && analytic === undefined) {
      const momentum: IMomentum = prepareMomentum(new Map());
      lower = boundaryAt(
        stencil.lower,
        Math.max(stencil.start, stencil.lower - delta),
        Math.min(stencil.end, stencil.lower + delta),
        momentum,
      );
      upper =
        stencil.upper === stencil.lower
          ? lower
          : boundaryAt(
              stencil.upper,
              Math.max(stencil.start, stencil.upper - delta),
              Math.min(stencil.end, stencil.upper + delta),
              momentum,
            );
    }

    function relative(t: number, momentum: IMomentum): IAutoMovieVector3 {
      if (stencil === undefined) return momentum(t - difference, t + difference);
      const centre: number = Math.max(
        stencil.lower,
        Math.min(stencil.upper, t),
      );
      const a: number = Math.max(stencil.start, centre - delta);
      const b: number = Math.min(stencil.end, centre + delta);
      const fixed: IAirborneShapeHistoryBoundary | undefined =
        centre === stencil.lower
          ? lower
          : centre === stencil.upper
            ? upper
            : undefined;
      if (centre === t)
        return fixed === undefined ? momentum(a, b) : { ...fixed.central };
      const boundary: IAirborneShapeHistoryBoundary =
        fixed ?? boundaryAt(centre, a, b, momentum);
      return AutoMovieEngineVector3.add(
        boundary.central,
        AutoMovieEngineVector3.scale(
          boundary.change,
          (2 * (t - centre)) / (b - a),
        ),
      );
    }

    const evaluate = (t: number): IAirborneOwnedInstant => {
      const bones: IAutoMovieResolvedBones = shape(t);
      const posed: AutoMovieEngineKinematics.IPosedBody = pose(bones);
      const matrix: number[][] = tensor(posed);
      admit(matrix);
      const rates: AirborneShapeReduction.IRates | undefined = analytic?.(
        t,
        bones,
      );
      const instantaneous: IAutoMovieBodyMomentum | undefined =
        rates !== undefined &&
        requiredIndexes.every((index: number): boolean => rates[index] !== undefined)
          ? momentumRates(posed, bones, rates)
          : undefined;
      const angular: IAutoMovieVector3 =
        instantaneous?.angular ??
        relative(t, prepareMomentum(new Map([[t, posed]])));
      return AirborneShapeInertia(matrix, angular);
    };
    return Object.assign(evaluate, { native: true as const });
  }
}

type IMomentum = (start: number, end: number) => IAutoMovieVector3;

interface IAirborneShapeHistorySpan {
  start: number;
  end: number;
}

interface IAirborneShapeHistoryStencil {
  start: number;
  end: number;
  lower: number;
  upper: number;
}

interface IAirborneShapeHistoryBoundary {
  central: IAutoMovieVector3;
  change: IAutoMovieVector3;
}
