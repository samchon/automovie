import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";
import {
  physicalSegmentIndex,
} from "../physical-geometry/physicalSegmentIndex";
import type {
  IAccumulatePhysicalMotorTorquesLink,
} from "./IAccumulatePhysicalMotorTorquesLink";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function prepareAccumulatePhysicalMotorTorques(
  fixed: Pick<
    AutoMovieEnginePhysics.IAccumulatePhysicalMotorTorquesInput,
    "profile" | "chain" | "carrier"
  >,
): (
  input: Omit<
    AutoMovieEnginePhysics.IAccumulatePhysicalMotorTorquesInput,
    "profile" | "chain" | "carrier"
  >,
) => (IAutoMovieVector3 | undefined)[] {
  const ancestors: string[] = [];
  let carrier: string | undefined = fixed.carrier;
  while (carrier) {
    ancestors.push(carrier);
    carrier = fixed.profile.joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean => joint.child === carrier,
    )?.parent;
  }
  const links: readonly IAccumulatePhysicalMotorTorquesLink[] =
    fixed.chain.flatMap((bone): IAccumulatePhysicalMotorTorquesLink[] => {
      if (!ancestors.includes(bone)) return [];
      const index: number = fixed.profile.joints.findIndex(
        (candidate: IAutoMoviePhysicalJoint): boolean =>
          candidate.child === bone,
      );
      if (index < 0) return [];
      const joint: IAutoMoviePhysicalJoint = fixed.profile.joints[index]!;
      return [
        {
          index,
          joint,
          parent: physicalSegmentIndex(fixed.profile, joint.parent),
        },
      ];
    });
  return (
    input: Omit<
      AutoMovieEnginePhysics.IAccumulatePhysicalMotorTorquesInput,
      "profile" | "chain" | "carrier"
    >,
  ): (IAutoMovieVector3 | undefined)[] => {
    const torques: (IAutoMovieVector3 | undefined)[] = [...input.torques];
    for (const { index, joint, parent: at } of links) {
      const parent: AutoMovieEngineXpbdBody = input.segments[at]!;
      const rotation: IAutoMovieQuaternion = parent.rotation();
      const frame: IAutoMovieRigidTransform["rotation"] =
      multiply(
        rotation,
        joint.parentFrame.rotation,
      );
      const pivot: IAutoMovieVector3 = add(
        parent.translation(),
        rotateVector(
          rotation,
          joint.parentFrame.position,
        ),
      );
      const moment: IAutoMovieVector3 = add(
        cross(
          subtract(input.point, pivot),
          input.force,
        ),
        input.torque,
      );
      const local: IAutoMovieVector3 = rotateVector(
        inverse(frame),
        scale(moment, input.reverse ? -1 : 1),
      );
      torques[index] = add(
      torques[index] ?? { x: 0, y: 0, z: 0 },
      local,
    );
    }
    return torques;
  };
}
