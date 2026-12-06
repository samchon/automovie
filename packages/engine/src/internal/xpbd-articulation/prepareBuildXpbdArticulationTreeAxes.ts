import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { readXpbdJointAnchorArm } from "../xpbd-joint/readXpbdJointAnchorArm";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
 * An edge's free axes: columns, motors and present relative velocities.
 */
export function prepareBuildXpbdArticulationTreeAxes(
  joint: AutoMovieEngineXpbdJoint,
): (origin: IAutoMovieVector3) => AutoMovieEngineXpbdArticulation.IAxis[] {
  const parentFrame = joint.parentFrame();
  const childFrame = joint.childFrame();
  return (origin) => {
    const frame: IAutoMovieQuaternion = multiplyQuaternion(
      joint.parent.orientation,
      parentFrame.rotation,
    );
    const anchor: IAutoMovieVector3 = subtractVector3(
      addVector3(
        joint.child.center,
        readXpbdJointAnchorArm(joint.child, childFrame.position),
      ),
      origin,
    );
    const relative: IAutoMovieVector3 = subtractVector3(
      joint.child.angularVelocity,
      joint.parent.angularVelocity,
    );
  // A sequential chart moves each axis with the rotations composed before
  // it, so the motion subspace is the chart's axes at the joint's present
  // configuration (`AutoMovieEnginePhysicalJointChart.directions`).
    const { chart } = joint;
    const directions: IAutoMovieVector3[] | undefined =
    chart === undefined
      ? undefined
      : chart.directions(
          chart.nearest(
            multiplyQuaternion(
              inverseQuaternion(frame),
              multiplyQuaternion(
                joint.child.orientation,
                childFrame.rotation,
              ),
            ),
          ),
        );
    return joint.axes.map(
    (
      fixed: AutoMovieEngineXpbdJoint.IAxis,
      index: number,
    ): AutoMovieEngineXpbdArticulation.IAxis => {
      const e: IAutoMovieVector3 = rotateVectorQuaternion(
        frame,
        directions === undefined ? fixed.unit : directions[fixed.turn!]!,
      );
      const moment: IAutoMovieVector3 = crossVector3(
        anchor,
        e,
      );
      const motor: AutoMovieEngineXpbdJoint.IMotor | undefined =
        joint.motors[index];
      const axis: AutoMovieEngineXpbdArticulation.IAxis = {
        column: [e.x, e.y, e.z, moment.x, moment.y, moment.z],
        present: dotVector3(relative, e),
      };
      if (motor !== undefined && motor.damping > 0 && motor.maximumTorque > 0)
        axis.motor = motor;
      return axis;
    },
  );
  };
}
