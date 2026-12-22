import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySkinning as Skinning,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieModelProducts,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

/**
 * Pose the skin that a garment was fitted on.
 *
 * A bone of the skin that the performance does not pose goes with the next one toward
 * the root.
 *
 * @param bones Bones whose frames each pose lists.
 * @param parents The bone that each bone of the performance hangs from.
 * @returns Reader of the world `XYZ` triples of the skin's coarser drawing.
 */
export function prepareWearerSkin(
  { mesh, rest, helpers, frames, vertices }: IAutoMovieModelProducts.IWearerSkin,
  bones: readonly Bone[],
  parents: ReadonlyMap<Bone, Bone | null>,
): (pose: readonly Frame[]) => Float64Array {
  const skin = Skinning.prepareSkinMeshInto(mesh, rest, helpers);
  const subset: Int32Array = Int32Array.from(vertices);
  const whole: Float64Array = new Float64Array(mesh.positions.length);
  const slots: Map<Bone, number> = new Map(bones.map((bone, slot) => [bone, slot]));
  // The axes of a bone of the skin differ from those that a posed body turns, by the same turn in every pose.
  const riders = rest.map((row): { row: IAutoMovieResolvedBone; slot: number; ride: Frame } => {
    let carrier: Bone = row.bone;
    while (!slots.has(carrier)) carrier = parents.get(carrier) ?? "hips";
    return { row, slot: slots.get(carrier)!, ride: Rigid.prepareRelative(frames[carrier]!)(Rigid.bone(row)) };
  });
  return (pose) => {
    skin(riders.map(({ row, slot, ride }) => {
      const { position, rotation } = Rigid.prepareCompose(pose[slot]!)(ride);
      return { ...row, worldPosition: position, worldRotation: rotation };
    }), whole, undefined, undefined, subset);
    const placed: Float64Array = new Float64Array(3 * vertices.length);
    for (const [i, vertex] of vertices.entries())
      for (let axis: number = 0; axis < 3; ++axis) placed[3 * i + axis] = whole[3 * vertex + axis]!;
    return placed;
  };
}
