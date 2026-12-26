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
 * those that the rig reads of it, and they are made into one turn, each carried by the one before.
 * They are meant against the body at rest, so where the ball takes its own carrier along, as a raised
 * arm does its girdle, it gives back what the carrier adds. A lid, the tongue and a link that spreads a twist are no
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
    const still: IAutoMovieQuaternion = Q.multiply(
      RigPose.linkTurn(placeTo(numbered, link, []), numbered.links[link]!.parent),
      frame.rotation,
    );
    return [{
      bone,
      axes: rangesOf(axes),
      state: (angles) => turnTo(numbered, link, axes.reduce(
        (sum, { id, direction, rest }) =>
          Q.multiply(sum, Q.prepareAxisAngle(direction)(angles[id as ClinicalAxis] ?? rest)),
        still,
      )),
    }];
  });
}

/**
 * Find the values of one joint at which its link has a turn in the frame of the root, while all
 * others rest or follow. Each pass reads them beside the carrier as the values before have turned it.
 */
function turnTo(
  rig: RigPose.INumberedRig, link: number, { x, y, z, w }: IAutoMovieQuaternion,
): readonly IAutoMovieRigPose.IValue[] {
  const valuesOf: ReturnType<typeof RigPose.prepareJointValues> = RigPose.prepareJointValues(rig);
  let values: readonly IAutoMovieRigPose.IValue[] = [];
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const frames: Float64Array = placeTo(rig, link, values);
    frames.set([x, y, z, w], 7 * link + 3);
    const next = nameHumanRigValues(rig, valuesOf(link, frames));
    const settled: boolean = values.length > 0 &&
      next.every(({ value }, index) => Math.abs(value - values[index]!.value) <= SETTLED);
    values = next;
    if (settled) break;
  }
  return values;
}

/** Place the links up to one of them at some values, with the root at the origin. */
function placeTo(
  rig: RigPose.INumberedRig, link: number, values: readonly IAutoMovieRigPose.IValue[],
): Float64Array {
  const frames: Float64Array = new Float64Array(7 * rig.links.length);
  frames[6] = 1;
  RigPose.placeLinks(rig, RigPose.settleRigValues(rig, { values }), frames, 0, link);
  return frames;
}

/** Change of a value below which the carrier no longer moves, degrees. */
const SETTLED: number = 1e-7;

/** Passes at most. A carrier that takes half of each turn needs some thirty. */
const PASSES: number = 60;

function rangesOf(axes: readonly IAutoMovieRigAxis[]): IHumanClinicalJoint["axes"] {
  return CLINICAL.flatMap((id) => {
    const range = axes.find((one) => one.id === id)?.range;
    return range ? [{ id, ...range }] : [];
  });
}

const CLINICAL: readonly ClinicalAxis[] = ["flexion", "abduction", "twist"];
