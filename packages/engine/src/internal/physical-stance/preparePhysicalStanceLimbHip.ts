import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { multiply, rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";
import type { IPhysicalStanceLimbHip } from "./IPhysicalStanceLimbHip";
import type { IPhysicalStanceLimbHipAxis } from "./IPhysicalStanceLimbHipAxis";
import type { PhysicalStanceLimbHip } from "./PhysicalStanceLimbHip";

/**
 * Prepare a stance limb's hip centre and capped axes from native segments.
 *
 * The moment held about a horizontal axis a, in N m, is
 * sum min(tau+, tau-) |e_i . a|. With a foot force, each axis keeps its cap on
 * the side it already turns, less that force's torque
 * tau_i = -f e_i . ((p - o) x n) (tau = J^T f, as
 * `AutoMovieEnginePhysicalLegCapacity` reads it). Undefined without the joint
 * or its parent.
 */
export function preparePhysicalStanceLimbHip(
  profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">,
  limb: IAutoMovieFootfallPattern.ILimb,
): PhysicalStanceLimbHip {
  const joint: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
    (candidate: IAutoMoviePhysicalJoint): boolean =>
      candidate.child === limb.chain[0],
  );
  if (!joint) return (): undefined => undefined;
  const index: number = physicalSegmentIndex(profile, joint.parent);
  const axes: readonly IPhysicalStanceLimbHipAxis[] = joint.axes.map(
    (entry: IAutoMoviePhysicalJointAxis): IPhysicalStanceLimbHipAxis => {
      const reverse: number = entry.reverseTorque ?? entry.maximumTorque;
      return {
        axis: {
          x: entry.axis === "x" ? 1 : 0,
          y: entry.axis === "y" ? 1 : 0,
          z: entry.axis === "z" ? 1 : 0,
        },
        maximum: entry.maximumTorque,
        reverse,
        held: Math.min(entry.maximumTorque, reverse),
      };
    },
  );
  return (
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[],
  ): IPhysicalStanceLimbHip | undefined => {
    const parent:
      | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
      | undefined = segments[index];
    if (!parent) return undefined;
    const frame: IAutoMovieQuaternion = multiply(
      parent.rotation(),
      joint.parentFrame.rotation,
    );
    return {
      pivot: add(
        parent.translation(),
        rotateVector(
          parent.rotation(),
          joint.parentFrame.position,
        ),
      ),
      axes: axes.map(
        (entry: IPhysicalStanceLimbHipAxis): IPhysicalStanceLimbHipAxis => ({
          ...entry,
          axis: rotateVector(frame, entry.axis),
        }),
      ),
    };
  };
}
