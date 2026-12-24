import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySkinning as Skinning,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieModelProducts,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { keyWearerCorrection } from "./keyWearerCorrection";

/**
 * Pose the skin that a garment was fitted on through a motion.
 *
 * A bone of the skin that the performance does not pose goes with the next one toward
 * the root.
 *
 * @param bones Bones whose frames each pose lists.
 * @param parents The bone that each bone of the performance hangs from.
 * @param poses World frames of the bones at each step.
 * @param tolerance Metres by which a vertex may miss its correctives.
 * @returns Reader of the world `XYZ` triples of the skin's coarser drawing at one step.
 */
export function prepareWearerSkin(
  { mesh, rest, helpers, frames, vertices }: IAutoMovieModelProducts.IWearerSkin,
  bones: readonly Bone[],
  parents: ReadonlyMap<Bone, Bone | null>,
  poses: readonly (readonly Frame[])[],
  tolerance: number,
): (step: number) => Float64Array {
  const skin = Skinning.prepareSkinMeshInto(mesh, rest, helpers);
  const subset: Int32Array = Int32Array.from(vertices);
  const whole: Float64Array = new Float64Array(mesh.positions.length);
  const slots: Map<Bone, number> = new Map(
    bones.map((bone, slot) => [bone, slot]),
  );
  // The axes of a bone of the skin differ from those that a posed body turns, by the same turn in every pose.
  const riders = rest.map(
    (row): { row: IAutoMovieResolvedBone; slot: number; ride: Frame } => {
      let carrier: Bone = row.bone;
      while (!slots.has(carrier)) carrier = parents.get(carrier) ?? "hips";
      return {
        row,
        slot: slots.get(carrier)!,
        ride: Rigid.prepareRelative(frames[carrier]!)(Rigid.bone(row)),
      };
    },
  );
  const stand = (pose: readonly Frame[]): IAutoMovieResolvedBone[] => riders.map(
    ({ row, slot, ride }) => {
      const { position, rotation } = Rigid.prepareCompose(pose[slot]!)(ride);
      return { ...row, worldPosition: position, worldRotation: rotation };
    },
  );

  let correction: ((step: number) => Float64Array) | undefined;
  const offsets: Float64Array = new Float64Array(mesh.positions.length);
  if (mesh.skin!.correctives) {
    const correct = Skinning.prepareSkinOffsets(mesh, rest, helpers);
    correction = keyWearerCorrection(poses, (pose) => {
      const all: Float64Array = correct(stand(pose));
      const kept: Float64Array = new Float64Array(3 * subset.length);
      for (const [i, vertex] of subset.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          kept[3 * i + axis] = all[3 * vertex + axis]!;
      return kept;
    }, tolerance);
  }
  return (step) => {
    const kept: Float64Array | undefined = correction?.(step);
    if (kept)
      for (const [i, vertex] of subset.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          offsets[3 * vertex +
          axis] = kept[3 * i +
          axis]!;
    skin(stand(poses[step]!), whole, undefined, undefined, subset, offsets);
    const placed: Float64Array = new Float64Array(3 * subset.length);
    for (const [i, vertex] of subset.entries())
      for (let axis: number = 0; axis < 3; ++axis)
        placed[3 * i +
        axis] = whole[3 * vertex +
        axis]!;
    return placed;
  };
}
