import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieGeometrySwingTwistRange } from "../../kinematics/joint/AutoMovieGeometrySwingTwistRange";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryPhysicalJointChartOperations } from "../../operations/AutoMovieGeometryPhysicalJointChartOperations";

const prepareProjectSwingTwist = AutoMovieGeometryKinematicsOperations.prepareProjectSwingTwist;
const prepareJointChartCompose = AutoMovieGeometryPhysicalJointChartOperations.prepareJointChartCompose;
const prepareJointChartNearest = AutoMovieGeometryPhysicalJointChartOperations.prepareJointChartNearest;
const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const normalize = AutoMovieGeometryQuaternion.normalize;

export function prepareProjectPhysicalJointRotation(
  joint: IAutoMoviePhysicalJoint,
): (
  rotation: IAutoMovieRigidTransform["rotation"],
) => IAutoMovieRigidTransform["rotation"] {
  /*
   * Admit a relative joint rotation to the joint's one admitted set. A ball joint
   * gated by swing and twist (`range`) is admitted on that gate, the set the
   * range-of-motion gate and the take's range verdict read: the bone's
   * rest-relative rotation in its own frame (`basis q basis^-1`) brought into the
   * range (`AutoMovieGeometrySwingTwistRange.project`: its direction back along its great circle
   * from rest to the region's radius there, its twist clamped to its interval),
   * closed form. In the range's own chart the set is convex, the unit disc of
   * directions times the twist interval (`AutoMovieGeometrySwingTwistRange.chart`), and the
   * projection clamps each factor; no box applies, the clinical angles being
   * readings of such a joint, not limits. A joint declaring a sequential chart
   * (`order`) is admitted in it (`AutoMovieGeometryPhysicalJointChart`): each Tait-Bryan
   * angle clamped into its free axis's range, a locked one held at zero.
   * Otherwise the solver's independent twist coordinates, 2 atan(q.axis / w) per
   * free axis: with positive quaternion w, each free coordinate is 2 atan(q.axis
   * / w); locked coordinates require a zero numerator. This projects that
   * coordinate box, rather than claiming a nearest rotation in geodesic distance.
   * At a half turn the finite Rodrigues representation stops within 1e-12
   * radians.
   */
  function size(rotation: IAutoMovieRigidTransform["rotation"]): number {
    const norm: number = Math.hypot(
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    );
    if (norm === 0) throw new Error("Invalid physical joint rotation");
    return norm;
  }
  if (joint.range !== undefined) {
    const gate: NonNullable<IAutoMoviePhysicalJoint["range"]> = joint.range;
    const inverse: IAutoMovieRigidTransform["rotation"] =
      inverseQuaternion(gate.basis);
    const project: ReturnType<
      typeof AutoMovieGeometrySwingTwistRange.prepareProject
    > = prepareProjectSwingTwist(gate.constraint, gate.frame);
    return (
      rotation: IAutoMovieRigidTransform["rotation"],
    ): IAutoMovieRigidTransform["rotation"] => {
      const norm: number = size(rotation);
      const unit: IAutoMovieRigidTransform["rotation"] = {
        x: rotation.x / norm,
        y: rotation.y / norm,
        z: rotation.z / norm,
        w: rotation.w / norm,
      };
      const own: IAutoMovieRigidTransform["rotation"] =
        multiply(multiply(gate.basis, unit), inverse);
      const admitted: IAutoMovieRigidTransform["rotation"] =
        project(own);
      return admitted === own
        ? unit
        : normalize(multiply(multiply(inverse, admitted), gate.basis));
    };
  }
  // A joint with a sequential chart is admitted in it: each angle of the
  // rotation's decomposition clamped into its free axis's range, a locked
  // axis's held at zero, and the angles composed back.
  if (joint.order !== undefined) {
    const order: IAutoMoviePhysicalJointAxis["axis"][] = joint.order;
    const nearest: (rotation: IAutoMovieQuaternion) => number[] =
      prepareJointChartNearest(joint);
    const compose: (values: readonly number[]) => IAutoMovieQuaternion =
      prepareJointChartCompose(order);
    const ranges: readonly (IAutoMoviePhysicalJointAxis | undefined)[] =
      order.map(ranged);
    return (
      rotation: IAutoMovieRigidTransform["rotation"],
    ): IAutoMovieRigidTransform["rotation"] => {
      const norm: number = size(rotation);
      return compose(
        nearest({
          x: rotation.x / norm,
          y: rotation.y / norm,
          z: rotation.z / norm,
          w: rotation.w / norm,
        }).map((angle: number, at: number): number => {
          const range: IAutoMoviePhysicalJointAxis | undefined = ranges[at];
          return range === undefined
            ? 0
            : Math.max(range.minimum, Math.min(range.maximum, angle));
        }),
      );
    };
  }
  function ranged(
    axis: IAutoMoviePhysicalJointAxis["axis"],
  ): IAutoMoviePhysicalJointAxis | undefined {
    return joint.axes.find(
      (candidate: IAutoMoviePhysicalJointAxis): boolean =>
        candidate.axis === axis,
    );
  }
  const rangeX: IAutoMoviePhysicalJointAxis | undefined = ranged("x");
  const rangeY: IAutoMoviePhysicalJointAxis | undefined = ranged("y");
  const rangeZ: IAutoMoviePhysicalJointAxis | undefined = ranged("z");
  return (
    rotation: IAutoMovieRigidTransform["rotation"],
  ): IAutoMovieRigidTransform["rotation"] => {
    const norm: number = size(rotation);
    const sign: number = rotation.w < 0 ? -1 : 1;
    const denominator: number = Math.max(Math.abs(rotation.w) / norm, 1e-12);
    function coordinate(
      range: IAutoMoviePhysicalJointAxis | undefined,
      value: number,
    ): number {
      if (!range) return 0;
      const angle: number =
        2 * Math.atan2((value * sign) / norm, denominator);
      const admitted: number = Math.max(
        -Math.PI + 1e-12,
        Math.min(
          Math.PI - 1e-12,
          Math.max(range.minimum, Math.min(range.maximum, angle)),
        ),
      );
      return Math.tan(admitted / 2);
    }
    const x: number = coordinate(rangeX, rotation.x);
    const y: number = coordinate(rangeY, rotation.y);
    const z: number = coordinate(rangeZ, rotation.z);
    const length: number = Math.hypot(x, y, z, 1);
    return {
      x: x / length,
      y: y / length,
      z: z / length,
      w: 1 / length,
    };
  };
}
