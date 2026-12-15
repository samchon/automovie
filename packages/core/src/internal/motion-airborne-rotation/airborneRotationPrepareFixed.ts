import type {
  IAutoMovieBodyMomentum,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import type { AutoMovieCoreMotionAirborneRotation } from "../../motion/trajectory/AutoMovieCoreMotionAirborneRotation";
import { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import type { IAirborneOwnedInstant } from "../airborne-motion/IAirborneOwnedInstant";
import type { IReduction as IAirborneShapeReductionReduction } from "../airborne-motion/airborne-shape-reduction/IReduction";
import { prepareAirborneShapeReduction } from "../airborne-motion/airborne-shape-reduction/prepareAirborneShapeReduction";
import { declareConstantAirborneFactor } from "../airborne-motion/constant-airborne-factor/declareConstantAirborneFactor";
import type { IPosedBody } from "../body-momentum/IPosedBody";
import { prepareResolveBoneRates } from "../bone-rates/prepareResolveBoneRates";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import type { IPreparedPhysicalInertiaFactor } from "../physical-inertia/IPreparedPhysicalInertiaFactor";
import { preparePhysicalInertiaFactor } from "../physical-inertia/preparePhysicalInertiaFactor";

/**
 * Prepare the history of a shape held fixed over its span, from a copied rig
 * and fully resolved bones: one inertia and zero relative momentum.
 */
export function airborneRotationPrepareFixed(
  model: AutoMovieCoreMotionAirborneRotation.IMassModel,
  skeleton: IAutoMovieSkeleton,
  source: IAutoMovieResolvedBones,
  span: (IAutoMovieIntegrateAirborneRotation.IHistorySpan) | undefined,
): IAutoMovieIntegrateAirborneRotation.IHistory | undefined {
  if (span !== undefined && span.end <= span.start)
    throw new Error("A constant airborne shape needs an increasing span");
  const rig: IAutoMovieSkeleton = structuredClone(skeleton);
  const bones: IAutoMovieResolvedBones = source.map(
    (
      bone: IAutoMovieResolvedBone | undefined,
    ): IAutoMovieResolvedBone | undefined => structuredClone(bone),
  );
  const local: readonly (IAutoMovieVector3 | undefined)[] = bones.map(
    (
      bone: IAutoMovieResolvedBone | undefined,
    ): IAutoMovieVector3 | undefined =>
      bone === undefined ? undefined : { x: 0, y: 0, z: 0 },
  );
  const rates: ReturnType<
    ReturnType<typeof prepareResolveBoneRates>
  > = prepareResolveBoneRates(
    indexSkeletonTopology(rig),
  )(bones, local, {
    position: { x: 0, y: 0, z: 0 },
    linear: { x: 0, y: 0, z: 0 },
    angular: { x: 0, y: 0, z: 0 },
  });
  if (rates === undefined) return undefined;

  // Bones that lack a mass-bearing one prove no fixed shape: the rates skip an
  // absent subtree without refusing it, so completeness is read here, before
  // the mass model would throw for the bone it cannot pose.
  const reduction: IAirborneShapeReductionReduction =
    prepareAirborneShapeReduction(model);
  for (const bone of reduction.bones)
    if (rates[AutoMovieCoreBoneIndex[bone]] === undefined) return undefined;
  const posed: IPosedBody = reduction.pose(bones);
  const matrix: number[][] = reduction.tensor(posed);
  reduction.admit(matrix);
  const momentum: IAutoMovieBodyMomentum = reduction.rates(posed, bones, rates);
  if (
    !(
      momentum.angular.x === 0 &&
      momentum.angular.y === 0 &&
      momentum.angular.z === 0
    )
  )
    return undefined;
  const factor: IPreparedPhysicalInertiaFactor | null =
    preparePhysicalInertiaFactor(matrix);
  const inertia: IAutoMoviePrincipalTensorFrame =
    AutoMovieCorePhysics.physicalPrincipalAxes(matrix);
  return declareConstantAirborneFactor(
    (): IAirborneOwnedInstant => ({
      factor: factor ?? undefined,
      inertia: {
        moments: { ...inertia.moments },
        rotation: { ...inertia.rotation },
      },
      relative: { x: 0, y: 0, z: 0 },
    }),
    factor,
    span,
  );
}
