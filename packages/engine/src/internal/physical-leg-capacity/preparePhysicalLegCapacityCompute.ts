import type { IAutoMoviePhysicalJoint, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalLegCapacity } from "../../physics/AutoMovieEnginePhysicalLegCapacity";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { multiply, rotateVector } from "../rotation/quaternion";
import { add, cross, dot, subtract } from "../vectors/vector3";
import type { IPhysicalLegCapacityAxis } from "./IPhysicalLegCapacityAxis";
import type { IPhysicalLegCapacityJoint } from "./IPhysicalLegCapacityJoint";

export function preparePhysicalLegCapacityCompute(
  prepared: AutoMovieEnginePhysicalLegCapacity.IPrepareInput,
): (input: AutoMovieEnginePhysicalLegCapacity.IInput) => number {
  const normal: IAutoMovieVector3 = prepared.normal ?? { x: 0, y: 1, z: 0 };
  const joints: readonly IPhysicalLegCapacityJoint[] = prepared.chain.flatMap(
    (bone: string): IPhysicalLegCapacityJoint[] => {
      const joint: IAutoMoviePhysicalJoint | undefined =
        prepared.profile.joints.find(
          (candidate: IAutoMoviePhysicalJoint): boolean =>
            candidate.child === bone,
        );
      return joint === undefined
        ? []
        : [
            {
              parent: physicalSegmentIndex(prepared.profile, joint.parent),
              frame: joint.parentFrame,
              axes: joint.axes.map(
                (axis): IPhysicalLegCapacityAxis => ({
                  unit: {
                    x: axis.axis === "x" ? 1 : 0,
                    y: axis.axis === "y" ? 1 : 0,
                    z: axis.axis === "z" ? 1 : 0,
                  },
                  forward: Math.max(0, axis.maximumTorque),
                  reverse: Math.max(
                    0,
                    axis.reverseTorque ?? axis.maximumTorque,
                  ),
                }),
              ),
            },
          ];
    },
  );
  return (input: AutoMovieEnginePhysicalLegCapacity.IInput): number => {
    let force: number = Infinity;
    for (const joint of joints) {
      const parent:
        | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
        | undefined = input.segments[joint.parent];
      if (!parent) continue;
      const rotation: IAutoMovieQuaternion = parent.rotation();
      const frame: IAutoMovieQuaternion = multiply(
        rotation,
        joint.frame.rotation,
      );
      const centre: IAutoMovieVector3 = add(
        parent.translation(),
        rotateVector(
          rotation,
          joint.frame.position,
        ),
      );
      const moment: IAutoMovieVector3 = cross(
        subtract(input.point, centre),
        normal,
      );
      for (const axis of joint.axes) {
        const turn: number = dot(
          rotateVector(frame, axis.unit),
          moment,
        );
        if (Math.abs(turn) <= 1e-9) continue;
        // The motor's torque per newton is -turn: positive needs the axis's
        // forward cap, negative its reverse one.
        const cap: number = -turn > 0 ? axis.forward : axis.reverse;
        force = Math.min(force, cap / Math.abs(turn));
      }
    }
    return force;
  };
}
