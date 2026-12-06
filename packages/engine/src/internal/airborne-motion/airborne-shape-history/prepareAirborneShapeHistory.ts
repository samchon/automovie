import type { IAutoMovieResolvedBones, AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieBodyMomentum } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { prepareAirborneOwnedInstant } from "../prepareAirborneOwnedInstant";
import type { IAirborneNativeHistory } from "../IAirborneNativeHistory";
import type { IAirborneOwnedInstant } from "../IAirborneOwnedInstant";

import type { MassInput as AirborneShapeReductionMassInput } from "../airborne-shape-reduction/MassInput";
import type { IAirborneShapeHistorySpan } from "./IAirborneShapeHistorySpan";
import type { IRates as IAirborneShapeHistoryRates } from "./IRates";
import type { IAirborneShapeHistoryStencil } from "./IAirborneShapeHistoryStencil";
import type { IReduction as IAirborneShapeReductionReduction } from "../airborne-shape-reduction/IReduction";
import { prepareAirborneShapeReduction } from "../airborne-shape-reduction/prepareAirborneShapeReduction";
import type { IMomentum } from "./IMomentum";
import type { IAirborneShapeHistoryBoundary } from "./IAirborneShapeHistoryBoundary";
import type { IRates as IAirborneShapeReductionRates } from "../airborne-shape-reduction/IRates";

/**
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
  model: AirborneShapeReductionMassInput,
  shape: (t: number) => IAutoMovieResolvedBones,
  difference: number,
  span?: IAirborneShapeHistorySpan,
  analytic?: IAirborneShapeHistoryRates,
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
  }: IAirborneShapeReductionReduction = prepareAirborneShapeReduction(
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
    const rates: IAirborneShapeReductionRates | undefined = analytic?.(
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
    return prepareAirborneOwnedInstant(matrix, angular);
  };
  return Object.assign(evaluate, { native: true as const });
}
