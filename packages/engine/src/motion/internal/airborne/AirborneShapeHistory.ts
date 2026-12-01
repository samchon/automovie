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
import { AirborneShapeReduction } from "./AirborneShapeReduction";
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
export function AirborneShapeHistory(
  model: AirborneShapeReduction.MassInput,
  shape: (seconds: number) => IAutoMovieResolvedBones,
  difference: number,
  span?: IAirborneShapeHistorySpan,
  analytic?: AirborneShapeHistory.IRates,
): IAirborneNativeHistory {
  const limits: IAirborneShapeHistorySpan | undefined =
    span === undefined ? undefined : { to: span.to, from: span.from };
  const delta: number =
    limits === undefined
      ? difference
      : Math.min(difference, (limits.to - limits.from) / 2);
  const stencil: IAirborneShapeHistoryStencil | undefined =
    limits === undefined
      ? undefined
      : {
          from: limits.from,
          to: limits.to,
          lower: limits.from + delta,
          upper: limits.to - delta,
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
  }: AirborneShapeReduction.IReduction = AirborneShapeReduction(model);

  function read(at: number): INode {
    const bones: IAutoMovieResolvedBones = shape(at);
    const posed: AutoMovieEngineKinematics.IPosedBody = pose(bones);
    if (analytic === undefined) return posed;
    const matrix: number[][] = tensor(posed);
    admit(matrix);
    const rates: ReturnType<AirborneShapeHistory.IRates> = analytic(at, bones);
    const complete: boolean =
      rates !== undefined &&
      required.every(
        (bone: AutoMovieHumanoidBone): boolean =>
          rates[AutoMovieEngineBoneIndex[bone]] !== undefined,
      );
    const instantaneous: IAutoMovieBodyMomentum | undefined =
      rates === undefined || !complete
        ? undefined
        : momentumRates(posed, bones, rates);
    return { ...posed, rated: { matrix, relative: instantaneous?.angular } };
  }
  function momentum(from: number, to: number): IAutoMovieVector3 {
    const before: AutoMovieEngineKinematics.IPosedBody = read(from);
    const after: AutoMovieEngineKinematics.IPosedBody = read(to);
    return interval(before, after, to - from).angular;
  }
  function boundaryAt(
    centre: number,
    limit: IAirborneShapeHistoryStencil,
  ): IAirborneShapeHistoryBoundary {
    const a: number = Math.max(limit.from, centre - delta);
    const b: number = Math.min(limit.to, centre + delta);
    return {
      central: momentum(a, b),
      change: AutoMovieEngineVector3.subtract(
        momentum(centre, b),
        momentum(a, centre),
      ),
    };
  }

  // The two boundary stencils are fixed by the span. A rated history reads
  // them only where its rates fall short, at the second that asks.
  const sampled: IAirborneShapeHistoryStencil | undefined =
    analytic === undefined ? stencil : undefined;
  const lower: IAirborneShapeHistoryBoundary | undefined =
    sampled && boundaryAt(sampled.lower, sampled);
  const upper: IAirborneShapeHistoryBoundary | undefined =
    sampled && boundaryAt(sampled.upper, sampled);
  function evaluate(seconds: number): IAirborneOwnedInstant {
    const node: INode = read(seconds);
    const matrix: number[][] = node.rated?.matrix ?? tensor(node);
    if (node.rated === undefined) admit(matrix);
    if (node.rated?.relative !== undefined)
      return AirborneShapeInertia(matrix, node.rated.relative);
    if (stencil === undefined)
      return AirborneShapeInertia(
        matrix,
        momentum(seconds - difference, seconds + difference),
      );
    const centre: number = Math.max(
      stencil.lower,
      Math.min(stencil.upper, seconds),
    );
    const a: number = Math.max(stencil.from, centre - delta);
    const b: number = Math.min(stencil.to, centre + delta);
    if (centre === seconds)
      return AirborneShapeInertia(matrix, momentum(a, b));
    const boundary: IAirborneShapeHistoryBoundary =
      (centre === stencil.lower ? lower : upper) ??
      boundaryAt(centre, stencil);
    return AirborneShapeInertia(
      matrix,
      AutoMovieEngineVector3.add(
        boundary.central,
        AutoMovieEngineVector3.scale(
          boundary.change,
          (2 * (seconds - centre)) / (b - a),
        ),
      ),
    );
  }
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
    seconds: number,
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
  from: number;
  to: number;
}

interface IAirborneShapeHistoryStencil {
  from: number;
  to: number;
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
