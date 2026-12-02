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
import { AirborneShapeInertia } from "./AirborneShapeInertia";
import {
  type AirborneShapeReduction,
  prepareAirborneShapeReduction,
} from "./AirborneShapeReduction";
import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * Reduce pure root-frame shapes to exact-time inertia and relative momentum.
 *
 * Difference is the existing central half-interval in seconds. A span moves its
 * stencil inside the flight and preserves the quadratic one-sided correction at
 * either boundary, whose two fixed stencils are read at preparation. The model
 * and pure shape stay unchanged while the history is read. An explicit
 * instantaneous-rate producer receives the same current bones; complete
 * mass-bearing rates use the shared centroidal reducer, while an unavailable or
 * incomplete declaration preserves the original stencil. Every read node
 * assesses derivatives during its shape read, including stencil neighbors, so
 * query order cannot change its derivative path.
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
  }: AirborneShapeReduction.IReduction = prepareAirborneShapeReduction(model);
  const requiredIndexes: readonly number[] = required.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  );

  const read: (t: number) => INode =
    analytic === undefined
      ? (t: number): INode => pose(shape(t))
      : (t: number): INode => {
          const bones: IAutoMovieResolvedBones = shape(t);
          const posed: AutoMovieEngineKinematics.IPosedBody = pose(bones);
          const matrix: number[][] = tensor(posed);
          admit(matrix);
          const rates: AirborneShapeReduction.IRates | undefined = analytic(
            t,
            bones,
          );
          const complete: boolean =
            rates !== undefined &&
            requiredIndexes.every(
              (index: number): boolean => rates[index] !== undefined,
            );
          const instantaneous: IAutoMovieBodyMomentum | undefined =
            rates === undefined || !complete
              ? undefined
              : momentumRates(posed, bones, rates);
          return {
            ...posed,
            rated: { matrix, relative: instantaneous?.angular },
          };
        };
  function momentum(start: number, end: number): IAutoMovieVector3 {
    const before: AutoMovieEngineKinematics.IPosedBody = read(start);
    const after: AutoMovieEngineKinematics.IPosedBody = read(end);
    return interval(before, after, end - start).angular;
  }
  function prepareBoundary(
    limit: IAirborneShapeHistoryStencil,
  ): (centre: number) => IAirborneShapeHistoryBoundary {
    return (centre: number): IAirborneShapeHistoryBoundary => {
      const a: number = Math.max(limit.start, centre - delta);
      const b: number = Math.min(limit.end, centre + delta);
      return {
        central: momentum(a, b),
        change: AutoMovieEngineVector3.subtract(
          momentum(centre, b),
          momentum(a, centre),
        ),
      };
    };
  }

  // The two boundary stencils are fixed by the span. A rated history reads
  // them only where its rates fall short, at the second that asks.
  const prepareRelative = (
    limit: IAirborneShapeHistoryStencil,
  ): ((t: number) => IAutoMovieVector3) => {
    const boundaryAt: (centre: number) => IAirborneShapeHistoryBoundary =
      prepareBoundary(limit);
    const lower: IAirborneShapeHistoryBoundary | undefined =
      analytic === undefined ? boundaryAt(limit.lower) : undefined;
    const upper: IAirborneShapeHistoryBoundary | undefined =
      analytic === undefined ? boundaryAt(limit.upper) : undefined;
    return (t: number): IAutoMovieVector3 => {
      const centre: number = Math.max(limit.lower, Math.min(limit.upper, t));
      const a: number = Math.max(limit.start, centre - delta);
      const b: number = Math.min(limit.end, centre + delta);
      if (centre === t) return momentum(a, b);
      const boundary: IAirborneShapeHistoryBoundary =
        (centre === limit.lower ? lower : upper) ?? boundaryAt(centre);
      return AutoMovieEngineVector3.add(
        boundary.central,
        AutoMovieEngineVector3.scale(
          boundary.change,
          (2 * (t - centre)) / (b - a),
        ),
      );
    };
  };
  const relative: (t: number) => IAutoMovieVector3 =
    stencil === undefined
      ? (t: number): IAutoMovieVector3 =>
          momentum(t - difference, t + difference)
      : prepareRelative(stencil);
  const evaluate: (t: number) => IAirborneOwnedInstant =
    analytic === undefined
      ? (t: number): IAirborneOwnedInstant => {
          const node: INode = read(t);
          const matrix: number[][] = tensor(node);
          admit(matrix);
          return AirborneShapeInertia(matrix, relative(t));
        }
      : (t: number): IAirborneOwnedInstant => {
          const { matrix, relative: rated }: INode.IRated = read(t).rated!;
          return AirborneShapeInertia(matrix, rated ?? relative(t));
        };
  return Object.assign(evaluate, { native: true as const });
}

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
}

/*
 * A private exact-time mass node retains only numeric physical sufficient data.
 */
interface INode extends AutoMovieEngineKinematics.IPosedBody {
  /*
   * Rated nodes admit their tensor before evaluating the current rate producer.
   */
  rated?: INode.IRated;
}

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

/*
 * Named shapes of `INode`.
 */
namespace INode {
  export interface IRated {
    /*
     * The same actual posed node's aggregate root-frame tensor.
     */
    matrix: number[][];

    /*
     * A complete valid derivative reduction, or explicit unavailable stencil
     * selection.
     */
    relative: IAutoMovieVector3 | undefined;
  }
}
