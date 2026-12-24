import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySkinning as Skinning,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieDressing,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { PlaygroundBodies } from "../playground/package/PlaygroundBodies";
import type { readPerformance } from "../takes/package/readPerformance";

/**
 * Stand the drawn skin of a dressing's wearer on the bones of a performance, and measure
 * how far a cloth stays outside it.
 *
 * The skin is the drawing that the garment was fitted on. What its coarser faces may miss
 * of the drawing is taken off the distance, so the skin itself is never closer.
 *
 * @param wearer The person that the dressing names.
 * @returns A reader of the least signed metres from the cloth's vertices and the middles
 *   of its edges to the skin at one pose, negative inside the body.
 */
export function prepareDrawnWearer(
  dressing: IAutoMovieDressing,
  wearer: ReturnType<typeof PlaygroundBodies.source>,
  compiler: AutoMovieCompiler,
): (
  bones: ReturnType<ReturnType<typeof readPerformance.bones>>,
  positions: ArrayLike<number>,
  indices: readonly number[],
) => number {
  const drawn = compiler.model.product(dressing, { type: "wearerSkin" });
  if (!drawn.success) throw new Error(drawn.errors.map(({ reason }) => reason).join("\n"));
  const rig = compiler.model.product(wearer, { type: "humanoid" });
  if (!rig.success) throw new Error(rig.errors.map(({ reason }) => reason).join("\n"));
  const { mesh, rest, helpers, frames, vertices, indices: faces, deviation } = drawn.value;
  const parents: ReadonlyMap<AutoMovieHumanoidBone, AutoMovieHumanoidBone | null> =
    new Map(rig.value.skeleton.bones.map(({ bone, parent }) => [bone, parent]));
  const pose = Skinning.prepareSkinMeshInto(mesh, rest, helpers);
  const offsets = mesh.skin?.correctives && Skinning.prepareSkinOffsets(mesh, rest, helpers);
  const subset: Int32Array = Int32Array.from(vertices);
  const xyz: Float64Array = new Float64Array(mesh.positions.length);

  return (bones, positions, indices) => {
    // The axes of the skin's bones differ from those of the performance by the same turn in every pose.
    const posed: IAutoMovieResolvedBone[] = rest.map((row) => {
      let carrier: AutoMovieHumanoidBone = row.bone;
      while (!bones[AutoMovieGeometryBoneIndex[carrier]]) carrier = parents.get(carrier) ?? "hips";
      const ride: IAutoMovieRigidTransform = Rigid.prepareRelative(frames[carrier]!)(Rigid.bone(row));
      const { position, rotation } = Rigid.prepareCompose(Rigid.bone(bones[AutoMovieGeometryBoneIndex[carrier]]!))(ride);
      return { ...row, worldPosition: position, worldRotation: rotation };
    });
    pose(posed, xyz, undefined, undefined, subset, offsets?.(posed));
    const query = AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery({
      positions: vertices.flatMap((vertex) => [xyz[3 * vertex]!, xyz[3 * vertex + 1]!, xyz[3 * vertex + 2]!]),
      indices: [...faces], normals: null, uvs: null, skin: null,
    }, { boundary: "open" });
    let least: number = Infinity;
    const read = (a: number, b: number): void => {
      const { signedDistance } = query([0, 1, 2].map((k) => (positions[3 * a + k]! + positions[3 * b + k]!) / 2));
      least = Math.min(least, signedDistance);
    };
    for (let i: number = 0; i < positions.length / 3; ++i) read(i, i);
    for (let i: number = 0; i < indices.length; ++i) {
      const [a, b]: number[] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
      if (a! < b!) read(a!, b!);
    }
    return least - deviation;
  };
}
