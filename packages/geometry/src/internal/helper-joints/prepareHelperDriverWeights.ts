import { AutoMovieGeometryDenseLinearAlgebraOperations } from "../../operations/AutoMovieGeometryDenseLinearAlgebraOperations";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRotationOperations } from "../../operations/AutoMovieGeometryRotationOperations";
import type {
  AutoMovieClinicalAxis,
  IAutoMovieHelperDriver,
  IAutoMovieHelperDriverPose,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

const prepareDenseSolver = AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseSolver;
const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
type IJointComposer = AutoMovieGeometryKinematicsOperations.IJointComposer;
const prepareJointToQuaternionOnBasis = AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis;
const prepareSplitSwingTwist = AutoMovieGeometryRotationOperations.prepareSplitSwingTwist;
const prepareSwingTwistProjection = AutoMovieGeometryRotationOperations.prepareSwingTwistProjection;
const angle = AutoMovieGeometryQuaternion.angle;
const identity = AutoMovieGeometryQuaternion.identity;
const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;

/**
 * Prepare the example weights of a pose-space helper driver.
 *
 * Radial basis interpolation over the source bone's articulation (Lewis,
 * Cordner and Fong 2000, "Pose space deformation", section 4): each example's
 * articulation is composed on the source's clinical axes and reduced by the
 * driver's distance to the whole rotation, its swing or its twist about the
 * driver's twist axis (`prepareSplitSwingTwist`). The kernel of the geodesic
 * arcs between examples is factored once, and each read solves it for the
 * kernel of the arcs from the read articulation, so an example's own
 * articulation weighs one on itself and zero on the others. The solved
 * weights are clamped to `[0, 1]`, scaled to sum to one when the driver
 * normalizes or they sum above one, and zeroed at or below the threshold.
 *
 * @param driver The driver.
 * @param axes The source's clinical axes.
 * @param frame The source's clinical rest frame, where given.
 * @returns The reader of the source's joint record, absent at rest, giving
 *   one weight per example in `driver.poses` order in an array reused across
 *   calls; null when the kernel matrix has no usable factorization.
 */
export function prepareHelperDriverWeights(
  driver: IAutoMovieHelperDriver,
  axes: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
):
  | ((
      joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis> | undefined,
    ) => Float64Array)
  | null {
  const basis: IAutoMovieJointAxes = normalizeClinicalJointAxes(
    axes,
    "helper driver source axes",
  );
  const compose: IJointComposer = prepareJointToQuaternionOnBasis(basis, frame);
  const reduce: (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    prepareReduction();
  function prepareReduction(): typeof reduce {
    if (driver.distance === "rotation")
      return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion => rotation;
    const axis: IAutoMovieVector3 =
      typeof driver.distance === "string" ? basis.twist : driver.distance.axis;
    const component: "swing" | "twist" =
      typeof driver.distance === "string"
        ? driver.distance
        : driver.distance.type;
    if (component === "swing") {
      const split: ReturnType<typeof prepareSplitSwingTwist> =
        prepareSplitSwingTwist(axis);
      return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion =>
        split(rotation).swing;
    }
    const twist: ReturnType<typeof prepareSwingTwistProjection> =
      prepareSwingTwistProjection(axis);
    return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion =>
      twist(rotation) ?? identity();
  }
  const radius: number = driver.radius * DEG2RAD;
  function kernel(distance: number): number {
    const ratio: number = distance / radius;
    return driver.kernel === "gaussian"
      ? Math.exp(-ratio * ratio)
      : driver.kernel === "exponential"
        ? Math.exp(-ratio)
        : Math.max(0, 1 - ratio);
  }
  const examples: IAutoMovieQuaternion[] = driver.poses.map(
    (pose: IAutoMovieHelperDriverPose): IAutoMovieQuaternion =>
      reduce(compose(pose)),
  );
  const solve: ((right: readonly number[]) => number[]) | null =
    prepareDenseSolver(
      examples.map((a: IAutoMovieQuaternion): number[] =>
        examples.map((b: IAutoMovieQuaternion): number => kernel(angle(a, b))),
      ),
    );
  if (solve === null) return null;
  const rest: IAutoMovieQuaternion = reduce(identity());
  const right: number[] = new Array<number>(examples.length);
  const weights: Float64Array = new Float64Array(examples.length);
  return (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis> | undefined,
  ): Float64Array => {
    const read: IAutoMovieQuaternion =
      joint === undefined ? rest : reduce(compose(joint));
    for (let k: number = 0; k < examples.length; ++k)
      right[k] = kernel(angle(read, examples[k]!));
    const solved: number[] = solve(right);
    let sum: number = 0;
    for (let k: number = 0; k < examples.length; ++k) {
      const clamped: number = Math.min(1, Math.max(0, solved[k]!));
      weights[k] = clamped;
      sum += clamped;
    }
    const scale: number =
      sum > 0 && (driver.normalize || sum > 1) ? 1 / sum : 1;
    for (let k: number = 0; k < examples.length; ++k) {
      const weight: number = weights[k]! * scale;
      weights[k] = weight <= driver.threshold ? 0 : weight;
    }
    return weights;
  };
}
