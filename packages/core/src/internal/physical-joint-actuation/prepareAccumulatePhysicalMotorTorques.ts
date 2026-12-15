import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieCorePhysics,
} from "../../physics/dynamics/AutoMovieCorePhysics";
import type {
  AutoMovieCoreXpbdBody,
} from "../../physics/solver/AutoMovieCoreXpbdBody";
import {
  physicalSegmentIndex,
} from "../physical-geometry/physicalSegmentIndex";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { add, cross, scale, subtract } from "../vectors/vector3";
import type {
  IAccumulatePhysicalMotorTorquesLink,
} from "./IAccumulatePhysicalMotorTorquesLink";

export function prepareAccumulatePhysicalMotorTorques(
  fixed: Pick<
    AutoMovieCorePhysics.IAccumulatePhysicalMotorTorquesInput,
    "profile" | "chain" | "carrier"
  >,
): (
  input: Omit<
    AutoMovieCorePhysics.IAccumulatePhysicalMotorTorquesInput,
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
      AutoMovieCorePhysics.IAccumulatePhysicalMotorTorquesInput,
      "profile" | "chain" | "carrier"
    >,
  ): (IAutoMovieVector3 | undefined)[] => {
    const torques: (IAutoMovieVector3 | undefined)[] = [...input.torques];
    for (const { index, joint, parent: at } of links) {
      const parent: AutoMovieCoreXpbdBody = input.segments[at]!;
      const rotation: IAutoMovieQuaternion = parent.rotation();
      const frame: IAutoMovieRigidTransform["rotation"] =
      multiply(rotation, joint.parentFrame.rotation);
      const pivot: IAutoMovieVector3 = add(
        parent.translation(),
        rotateVector(rotation, joint.parentFrame.position),
      );
      const moment: IAutoMovieVector3 = add(
        cross(subtract(input.point, pivot), input.force),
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
