import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigPoseOperations,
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
 *
 * @param numbered Numbering shared with the final placement of a stance.
 * @param numberOf Reader of names in that same numbering.
 */
export function listHumanClinicalJoints(
  { rig, readings = [] }: Pick<IAutoMovieSkinRig, "rig" | "readings">,
  numbered: AutoMovieGeometryRigPoseOperations.INumberedRig = AutoMovieGeometryRigPoseOperations.numberRig(rig),
  numberOf: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser["numberOf"] = AutoMovieGeometryRigPoseOperations.prepareRigNumbers(numbered.coordinates),
): readonly IHumanClinicalJoint[] {
  const byBone: Map<string, readonly IAutoMovieRigAxis[]> = new Map();
  for (const { joint, axes } of readings) if (!byBone.has(joint)) byBone.set(joint, axes);
  const links: Map<string, number> = new Map();
  numbered.links.forEach(({ id }, index) => {
    if (!links.has(id)) links.set(id, index);
  });
  let turns: ReturnType<typeof prepareTurns> | undefined;
  return (rig.joints ?? []).flatMap(({ id: bone, child, frame, motion }): readonly IHumanClinicalJoint[] => {
    if (!Object.hasOwn(AutoMovieHumanoidBoneParents, bone)) return [];
    if (motion.type === "axes")
      return [{
        bone,
        axes: rangesOf(motion.axes),
        state: (angles) => CLINICAL.flatMap((axis): readonly IAutoMovieRigPose.IValue[] => {
          const value: number | undefined = angles[axis];
          return value === undefined ? [] : [{ coordinate: { of: bone, axis }, value }];
        }),
      }];
    const axes: readonly IAutoMovieRigAxis[] | undefined = byBone.get(bone);
    if (axes === undefined) return [];
    turns ??= prepareTurns(numbered, numberOf);
    return [{ bone, axes: rangesOf(axes), state: turns(links.get(child)!, frame.rotation, axes) }];
  });
}

/**
 * Share the rest placement and the inverse of the joints over all requests.
 * A carrier may follow the ball. Each pass reads the ball against the carrier
 * as the previous values have placed it.
 */
function prepareTurns(
  rig: AutoMovieGeometryRigPoseOperations.INumberedRig, numberOf: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser["numberOf"],
): (link: number, rotation: IAutoMovieQuaternion, axes: readonly IAutoMovieRigAxis[]) => IHumanClinicalJoint["state"] {
  const rest: Float64Array = new Float64Array(7 * rig.links.length);
  rest[6] = 1;
  AutoMovieGeometryRigPoseOperations.placeLinks(rig, AutoMovieGeometryRigPoseOperations.settleRigValues(rig, { values: [] }, numberOf), rest, 0, rig.links.length - 1);
  const work: Float64Array = new Float64Array(rest.length);
  const valuesOf: ReturnType<typeof AutoMovieGeometryRigPoseOperations.prepareJointValues> = AutoMovieGeometryRigPoseOperations.prepareJointValues(rig);
  return (link, rotation, axes) => {
    const { parent, id } = rig.links[link]!;
    const still: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryRigPoseOperations.linkTurn(rest, parent), rotation);
    const steps = axes.map(({ id: axis, direction, rest: angle }) => ({
      axis: axis as ClinicalAxis, turn: AutoMovieGeometryQuaternion.prepareAxisAngle(direction), angle,
    }));
    // A follower may read other frames. Hide any later link left by a previous request.
    const end: number = 7 * (link + 1);
    const start: Float64Array = rest.subarray(0, end);
    const frames: Float64Array = work.subarray(0, end);
    return (angles) => {
      const { x, y, z, w } = steps.reduce(
        (sum, { axis, turn, angle }) => AutoMovieGeometryQuaternion.multiply(sum, turn(angles[axis] ?? angle)), still,
      );
      frames.set(start);
      let values: readonly IAutoMovieRigPose.IValue[] = [];
      let change: number = 0;
      for (let pass: number = 0; pass < PASSES; ++pass) {
        if (pass > 0)
          AutoMovieGeometryRigPoseOperations.placeLinks(rig, AutoMovieGeometryRigPoseOperations.settleRigValues(rig, { values }, numberOf), frames, 0, link);
        frames[end - 4] = x;
        frames[end - 3] = y;
        frames[end - 2] = z;
        frames[end - 1] = w;
        const next = nameHumanRigValues(rig, valuesOf(link, frames));
        if (next.length === 0) return next;
        if (pass > 0) {
          change = next.reduce((most, { value }, index) => Math.max(most, Math.abs(value - values[index]!.value)), 0);
          if (change <= SETTLED) return next;
        }
        values = next;
      }
      throw new Error(`Clinical turn of ${id} still changed by ${change} degrees after ${PASSES} passes.`);
    };
  };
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
