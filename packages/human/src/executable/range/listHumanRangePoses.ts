import {
  AutoMovieGeometryRandom,
  AutoMovieGeometryRigPoseOperations,
} from "@automovie/geometry";
import type { IAutoMovieRandom, IAutoMovieRigPose, IAutoMovieSkinRig } from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "../capture/IHumanCapturePoseEntry";
import type { IHumanClinicalJoint } from "../capture/IHumanClinicalJoint";
import { holdHumanRigValues } from "../capture/holdHumanRigValues";
import { listHumanClinicalJoints } from "../capture/listHumanClinicalJoints";

/**
 * List poses that cover the allowed range of some joints: each axis at both ends,
 * each corner of a joint's ranges, then mixtures of all the joints.
 *
 * A mixture puts every axis at an end in two of five draws and evenly between
 * the ends otherwise, because skin fails at the ends first. The rig
 * brings each pose back to what it admits. A bone that the rig
 * lacks or that has no range is left out.
 *
 * @param skin The rig of the prepared skin, whose ranges bound the poses.
 * @param bones The joints that move together.
 * @param mixtures The number of mixtures. The same number gives the same poses.
 */
export function listHumanRangePoses(
  skin: Pick<IAutoMovieSkinRig, "rig" | "readings">,
  bones: readonly string[],
  mixtures: number,
): IHumanCapturePoseEntry[] {
  const rig: AutoMovieGeometryRigPoseOperations.INumberedRig = AutoMovieGeometryRigPoseOperations.numberRig(skin.rig);
  const numberOf = AutoMovieGeometryRigPoseOperations.prepareRigNumbers(rig.coordinates);
  const known: readonly IHumanClinicalJoint[] = listHumanClinicalJoints(skin, rig, numberOf);
  const joints: IHumanClinicalJoint[] = bones.flatMap((bone) =>
    known.filter((joint) => joint.bone === bone)
      .map((joint) => ({ ...joint, axes: joint.axes.filter(({ least, most }) => most > least) }))
      .filter(({ axes }) => axes.length > 0));
  /** Turn one joint by the angle that each of its axes is given. */
  function stand(
    { axes, state }: IHumanClinicalJoint,
    angle: (axis: IHumanClinicalJoint["axes"][number], index: number) => number,
  ): readonly IAutoMovieRigPose.IValue[] {
    return state(Object.fromEntries(axes.map((axis, index) => [axis.id, angle(axis, index)])));
  }
  const entries: IHumanCapturePoseEntry[] = [];
  const add = (name: string, values: readonly IAutoMovieRigPose.IValue[]): void => {
    entries.push({ name, values: holdHumanRigValues(rig, values, numberOf) });
  };
  for (const joint of joints) {
    for (const { id } of joint.axes)
      for (const end of ["least", "most"] as const)
        add(`${joint.bone}.${id}.${end}`, stand(joint, (axis) =>
          axis.id === id ? axis[end] : Math.min(axis.most, Math.max(axis.least, 0))));
    if (joint.axes.length > 1)
      for (let corner = 0; corner < (1 << joint.axes.length); ++corner)
        add(`${joint.bone}.corner${corner}`, stand(joint, ({ least, most }, index) => ((corner >> index) & 1 ? most : least)));
  }
  const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed("range", ...joints.map(({ bone }) => bone)),
  );
  let drawn: number = 0;
  for (let mixture = 0; mixture < mixtures; ++mixture)
    add(`mixture${mixture}`, joints.flatMap((joint) => stand(joint, ({ least, most }) => {
      const share: number = (random.float(drawn++) - END) / (1 - 2 * END);
      return least + (most - least) * Math.min(1, Math.max(0, share));
    })));
  return entries;
}

/** The share of draws that lie at each end of an axis. */
const END: number = 0.2;
