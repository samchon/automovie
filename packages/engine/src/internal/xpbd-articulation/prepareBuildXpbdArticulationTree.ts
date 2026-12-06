import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { readXpbdJointAnchorArm } from "../xpbd-joint/readXpbdJointAnchorArm";
import { readXpbdArticulationState } from "./readXpbdArticulationState";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
 * A tree's states and edges, depth-first from its root so every edge follows
 * its parent's.
 */
export function prepareBuildXpbdArticulationTree(
  top: AutoMovieEngineXpbdArticulation.INode,
): () => AutoMovieEngineXpbdArticulation.ITree {
  const bodies: AutoMovieEngineXpbdBody[] = [top.body];
  const edges: IPreparedEdge[] = [];
  const places: (number | undefined)[] = [];
  places[top.body.handle] = 0;
  const stack: IVisit[] = [{ node: top, state: 0 }];
  while (stack.length !== 0) {
    const visit: IVisit = stack.pop()!;
    for (const next of visit.node.children) {
      const child: number = bodies.length;
      bodies.push(next.body);
      places[next.body.handle] = child;
      edges.push({
        parent: visit.state,
        child,
        joint: next.edge!,
        readAxes: prepareAxes(next.edge!),
      });
      stack.push({ node: next, state: child });
    }
  }
  return () => {
    const origin: IAutoMovieVector3 = top.body.center;
    const states: AutoMovieEngineXpbdArticulation.IState[] = [
      readXpbdArticulationState(top.body, origin),
    ];
    const current: AutoMovieEngineXpbdArticulation.IEdge[] = [];
    for (const { parent, child, joint, readAxes } of edges) {
      states.push(readXpbdArticulationState(bodies[child]!, origin));
      current.push({ parent, child, joint, axes: readAxes(origin) });
    }
    return { origin, free: top.body.dynamic, states, edges: current, places };
  };
}

interface IPreparedEdge {
  parent: number;
  child: number;
  joint: AutoMovieEngineXpbdJoint;
  readAxes: (origin: IAutoMovieVector3) => AutoMovieEngineXpbdArticulation.IAxis[];
}

/**
 * A node waiting in the depth-first walk with its state's index.
 */
interface IVisit {
  node: AutoMovieEngineXpbdArticulation.INode;
  state: number;
}

/**
 * An edge's free axes: columns, motors and present relative velocities.
 */
function prepareAxes(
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
