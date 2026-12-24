import type {
  IAutoMovieAngleRange,
  IAutoMovieMeasurePhysicalJointLimits,
  IAutoMovieMotionGeometry,
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSwingTwistRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySwingTwistRange } from "../../kinematics/joint/AutoMovieGeometrySwingTwistRange";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryPhysicalJointChartOperations } from "../../operations/AutoMovieGeometryPhysicalJointChartOperations";
import { AutoMovieGeometryRotationOperations } from "../../operations/AutoMovieGeometryRotationOperations";
import type { AutoMovieGeometryPhysicalJointChart } from "../../physics/constraint/AutoMovieGeometryPhysicalJointChart";
import type {
  IMeasurePhysicalJointLimitsAxis,
} from "./IMeasurePhysicalJointLimitsAxis";
import { prepareComponent } from "./prepareComponent";

const prepareReadSwingTwist = AutoMovieGeometryKinematicsOperations.prepareReadSwingTwist;
const prepareSwingTwistRadius = AutoMovieGeometryKinematicsOperations.prepareSwingTwistRadius;
const prepareJointChartCompose = AutoMovieGeometryPhysicalJointChartOperations.prepareJointChartCompose;
const prepareJointChartNearest = AutoMovieGeometryPhysicalJointChartOperations.prepareJointChartNearest;
const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const normalize = AutoMovieGeometryQuaternion.normalize;
const prepareNearestAngleAlias = AutoMovieGeometryMath.prepareNearestAngleAlias;
const rotationVectorLog = AutoMovieGeometryRotationOperations.rotationVectorLog;

export function prepareMeasurePhysicalJointLimits(
  joint: IAutoMovieMotionGeometry["joints"][number] &
    Pick<AutoMovieGeometryPhysicalJointChart.IJoint, "order"> &
    Pick<IAutoMoviePhysicalJoint, "range">,
): (
  parent: IAutoMovieRigidTransform,
  child: IAutoMovieRigidTransform,
) => IAutoMovieMeasurePhysicalJointLimits.IResult {
  /*
   * Measure every native angular constraint from displayed bone frames. A ball
   * joint gated by swing and twist (`range`) is measured on that gate, the set
   * its projection admits (`projectPhysicalJointRotation`): the swing (`x`) past
   * the region's radius on its great circle and the twist (`y`) past its
   * interval, radians, the third entry zero. A joint that declares a sequential
   * chart (`order`) is read in it, as the solver admits it
   * (`projectPhysicalJointRotation`): each Tait-Bryan angle of the chart's
   * reading (`AutoMovieGeometryPhysicalJointChart.nearest`) against its free axis's
   * range, a locked axis's, with the turn that reading leaves about it, against
   * zero; a pose the solver admitted then reads within its limits. Otherwise
   * free-axis limits use the wrapped twist projection 2 atan2(q.axis,q.w). Locked
   * coordinates use 2 asin(q.axis), avoiding a false pi error when another free
   * axis is at a half turn. Results are radians; native numerical tolerance
   * belongs to the caller, rather than being subtracted from the measurement.
   */
  function relativeTo(
    parent: IAutoMovieRigidTransform,
    child: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform["rotation"] {
    return multiply(
      inverseQuaternion(multiply(parent.rotation, joint.parentFrame.rotation)),
      multiply(child.rotation, joint.childFrame.rotation),
    );
  }
  if (joint.range !== undefined) {
    const gate: NonNullable<IAutoMoviePhysicalJoint["range"]> = joint.range;
    const inverse: IAutoMovieRigidTransform["rotation"] =
      inverseQuaternion(gate.basis);
    const interval: IAutoMovieAngleRange = gate.constraint.swingTwist!.twist;
    const radian: number = Math.PI / 180;
    const readAt: ReturnType<
      typeof AutoMovieGeometrySwingTwistRange.prepareRead
    > = prepareReadSwingTwist(gate.frame);
    const radiusAt: ReturnType<
      typeof AutoMovieGeometrySwingTwistRange.prepareRadius
    > = prepareSwingTwistRadius(gate.frame);
    const aliasAt: ReturnType<typeof AutoMovieGeometryMath.prepareNearestAngleAlias> =
      prepareNearestAngleAlias(interval);
    return (
      parent: IAutoMovieRigidTransform,
      child: IAutoMovieRigidTransform,
    ): IAutoMovieMeasurePhysicalJointLimits.IResult => {
      const own: IAutoMovieRigidTransform["rotation"] =
      multiply(
        multiply(gate.basis, normalize(relativeTo(parent, child))),
        inverse,
      );
      const reading: IAutoMovieSwingTwistRange.IReading = readAt(own);
      const turned: number = aliasAt(reading.twist);
      return [
      {
        axis: "x",
        angle: reading.swing * radian,
        violation:
          Math.max(
            0,
            reading.swing -
              radiusAt(reading.azimuth),
          ) * radian,
      },
      {
        axis: "y",
        angle: turned * radian,
        violation:
          Math.max(0, interval.min - turned, turned - interval.max) * radian,
      },
      { axis: "z", angle: 0, violation: 0 },
    ];
    };
  }
  const ranges: readonly IMeasurePhysicalJointLimitsAxis[] = (
    ["x", "y", "z"] as const
  ).map((axis): IMeasurePhysicalJointLimitsAxis => ({
    axis,
    at: joint.order?.indexOf(axis) ?? -1,
    read: prepareComponent(axis),
    range: joint.axes.find(
      (coordinate: (typeof joint.axes)[number]): boolean =>
        coordinate.axis === axis,
    ),
  }));
  if (joint.order !== undefined) {
    const nearest: (rotation: IAutoMovieQuaternion) => number[] =
      prepareJointChartNearest(joint);
    const compose: (values: readonly number[]) => IAutoMovieQuaternion =
      prepareJointChartCompose(joint.order);
    return (
      parent: IAutoMovieRigidTransform,
      child: IAutoMovieRigidTransform,
    ): IAutoMovieMeasurePhysicalJointLimits.IResult => {
      const unit: IAutoMovieRigidTransform["rotation"] =
      normalize(relativeTo(parent, child));
      const values: number[] = nearest(unit);
    // What the chart's reading leaves of the rotation turns the locked axes:
    // a locked axis reads its own angle plus that turn's component about it.
      const left: IAutoMovieVector3 = rotationVectorLog(
        multiply(unit, inverseQuaternion(compose(values))),
      );
      return ranges.map(
      ({
        axis,
        at,
        read,
        range,
      }): IAutoMovieMeasurePhysicalJointLimits.IResult[number] => {
        const angle: number =
          at < 0
            ? 0
            : range
              ? values[at]!
              : values[at]! + read(left);
        return {
          axis,
          angle,
          violation: range
            ? Math.max(0, range.minimum - angle, angle - range.maximum)
            : Math.abs(angle),
        };
      },
    );
    };
  }
  return (
    parent: IAutoMovieRigidTransform,
    child: IAutoMovieRigidTransform,
  ): IAutoMovieMeasurePhysicalJointLimits.IResult => {
    const relative: IAutoMovieRigidTransform["rotation"] = relativeTo(
      parent,
      child,
    );
    const sign: number = relative.w < 0 ? -1 : 1;
    return ranges.map(
    ({
      axis,
      read,
      range,
    }): IAutoMovieMeasurePhysicalJointLimits.IResult[number] => {
      const raw: number = range
        ? 2 * Math.atan2(read(relative), relative.w)
        : 2 * Math.asin(Math.max(-1, Math.min(1, read(relative) * sign)));
      const angle: number = Math.atan2(Math.sin(raw), Math.cos(raw));
      function distance(endpoint: number): number {
        return Math.abs(
          Math.atan2(Math.sin(angle - endpoint), Math.cos(angle - endpoint)),
        );
      }
      return {
        axis,
        angle,
        violation: range
          ? angle >= range.minimum && angle <= range.maximum
            ? 0
            : Math.min(distance(range.minimum), distance(range.maximum))
          : Math.abs(angle),
      };
    },
  );
  };
}
