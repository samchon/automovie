import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMomentum,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { resolveBoneRates } from "../../../kinematics/internal/resolveBoneRates";
import { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { AutoMovieEngineMotionAirborneRotation } from "../../AutoMovieEngineMotionAirborneRotation";
import { AirborneShapeInertia } from "./AirborneShapeInertia";
import { AirborneShapeReduction } from "./AirborneShapeReduction";
import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * Construct a genuinely fixed root-frame shape from copied rig/bone values.
 *
 * Unlike a sampled shape callback, all coefficients are actual immutable
 * constructor data. The caller's actual full native FK supplies every ancestor
 * with its actual clinical axes/rest frames; explicit zero local/root
 * derivatives propagate through its existing rate owner and the actual
 * centroidal reducer. The resulting numeric tensor and zero relative momentum
 * alone enter the returned reader. Each query issues fresh mutable data, so
 * editing a previous result cannot change any future history value.
 */
export function AirborneConstantShapeHistory(
  model: AirborneShapeReduction.MassInput,
  skeleton: IAutoMovieSkeleton,
  source: IAutoMovieResolvedBones,
  span?: AutoMovieEngineMotionAirborneRotation.IConstantSpan,
): IAirborneNativeHistory | undefined {
  if (span !== undefined && span.to <= span.from)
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
  const rates: ReturnType<typeof resolveBoneRates> = resolveBoneRates(
    AutoMovieEngineKinematics.indexSkeletonTopology(rig),
    bones,
    local,
    {
      position: { x: 0, y: 0, z: 0 },
      linear: { x: 0, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: 0 },
    },
  );
  if (rates === undefined) return undefined;

  // Bones that lack a mass-bearing one prove no fixed shape: the rates skip an
  // absent subtree without refusing it, so completeness is read here, before
  // the mass model would throw for the bone it cannot pose.
  const reduction: AirborneShapeReduction.IReduction =
    AirborneShapeReduction(model);
  if (
    reduction.bones.some(
      (bone: AutoMovieHumanoidBone): boolean =>
        rates[AutoMovieEngineBoneIndex[bone]] === undefined,
    )
  )
    return undefined;
  const posed: AutoMovieEngineKinematics.IPosedBody = reduction.pose(bones);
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
  const factor: physicalInertiaFactor.IPrepared | null =
    physicalInertiaFactor(matrix);
  return Object.assign(
    (_seconds: number): IAirborneOwnedInstant =>
      AirborneShapeInertia(matrix, { x: 0, y: 0, z: 0 }, factor),
    {
      native: true as const,
      constant: factor ?? undefined,
      span: span === undefined ? undefined : { ...span },
    },
  );
}
