import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { ClinicalAxis } from "../../internal/humanoid-rom/ClinicalAxis";
import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";
import type { IHumanClinicalJoint } from "./IHumanClinicalJoint";
import { nameHumanRigValues } from "./nameHumanRigValues";

/**
 * List the joints between the bones of a person by their clinical angles.
 *
 * Most joints turn by these angles themselves. A ball has other coordinates, so its angles are
 * those that the rig reads of it, and they are made into one turn, each carried by the one before,
 * from which the coordinates are read. A lid, the tongue and a link that spreads a twist are no
 * bones and are left out.
 */
export function listHumanClinicalJoints(
  { rig, readings = [] }: Pick<IAutoMovieSkinRig, "rig" | "readings">,
): readonly IHumanClinicalJoint[] {
  const numbered: RigPose.INumberedRig = RigPose.numberRig(rig);
  return (rig.joints ?? []).flatMap(({ id: bone, child, frame, motion }): readonly IHumanClinicalJoint[] => {
    if (!(bone in AutoMovieHumanoidBoneParents)) return [];
    if (motion.type === "axes")
      return [{
        bone,
        axes: rangesOf(motion.axes),
        state: (angles) => CLINICAL.flatMap((axis): readonly IAutoMovieRigPose.IValue[] => {
          const value: number | undefined = angles[axis];
          return value === undefined ? [] : [{ coordinate: { of: bone, axis }, value }];
        }),
      }];
    const axes: readonly IAutoMovieRigAxis[] | undefined = readings.find(({ joint }) => joint === bone)?.axes;
    if (axes === undefined) return [];
    const link: number = numbered.links.findIndex(({ id }) => id === child);
    return [{
      bone,
      axes: rangesOf(axes),
      state: (angles) => {
        const { x, y, z, w }: IAutoMovieQuaternion = axes.reduce(
          (sum, { id, direction, rest }) =>
            Q.multiply(sum, Q.prepareAxisAngle(direction)(angles[id as ClinicalAxis] ?? rest)),
          frame.rotation,
        );
        const frames: Float64Array = new Float64Array(7 * numbered.links.length);
        frames[7 * numbered.links[link]!.parent + 6] = 1;
        frames.set([x, y, z, w], 7 * link + 3);
        return nameHumanRigValues(numbered, RigPose.readJointValues(numbered, link, frames));
      },
    }];
  });
}

function rangesOf(axes: readonly IAutoMovieRigAxis[]): IHumanClinicalJoint["axes"] {
  return CLINICAL.flatMap((id) => {
    const range = axes.find((one) => one.id === id)?.range;
    return range ? [{ id, ...range }] : [];
  });
}

const CLINICAL: readonly ClinicalAxis[] = ["flexion", "abduction", "twist"];
