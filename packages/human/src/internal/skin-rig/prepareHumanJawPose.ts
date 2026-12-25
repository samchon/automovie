import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";
import type { IHumanSkinPoser } from "./IHumanSkinPoser";
import { prepareHumanSkinTurnBack } from "./prepareHumanSkinTurnBack";

/**
 * Prepare the skin of a head whose jaw alone turns, for shapes that are read in
 * the pose and stored before the skin's turn.
 *
 * @param input The bound skin without targets, its rig, and the vertices whose turn can be asked
 *   back.
 */
export function prepareHumanJawPose(input: {
  mesh: IAutoMovieMesh;
  rig: IHumanSkinPoser;
  vertices: Iterable<number>;
}): NonNullable<IHumanMouthTargetInput["jaw"]>["pose"] {
  const { mesh, rig: { rest, place } }: typeof input = input;
  const vertices: number[] = [...new Set(input.vertices)];
  const turnBack: ReturnType<typeof prepareHumanSkinTurnBack> =
    prepareHumanSkinTurnBack(mesh, rest);
  // Prepare skinning weights and joint transforms once; pre-skinning morph
  // deltas are accumulated into `combined` and passed as pre-skinning offsets.
  const skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(
      { ...mesh, targets: undefined },
      rest,
    );
  // The pose alone decides these offsets, whatever targets the skin carries.
  const offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest);
  const size: number = mesh.positions.length;
  const combined: Float64Array = new Float64Array(size);
  return (
    flexion: number,
    targets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[],
  ) => {
    const bones: readonly IAutoMovieResolvedBone[] = place([
      { coordinate: { of: "jaw", axis: "flexion" }, value: flexion },
    ]).bones;
    const base: Float64Array | undefined = offsets?.(bones);
    let preOffsets: Float64Array | undefined = base;
    if (targets.length > 0) {
      if (base !== undefined) combined.set(base);
      else combined.fill(0);
      for (let i: number = 0; i < targets.length; ++i) {
        const [target, weight] = targets[i]!;
        if (weight === 0) continue;
        const delta: ArrayLike<number> = target.positions;
        if (target.indices !== null && target.indices !== undefined) {
          const rows: ArrayLike<number> = target.indices;
          for (let row: number = 0; row < rows.length; ++row) {
            const vOff: number = 3 * rows[row]!;
            const rOff: number = 3 * row;
            combined[vOff] = combined[vOff]! + weight * delta[rOff]!;
            combined[vOff + 1] = combined[vOff + 1]! + weight * delta[rOff + 1]!;
            combined[vOff + 2] = combined[vOff + 2]! + weight * delta[rOff + 2]!;
          }
        } else {
          for (let k: number = 0; k < delta.length; ++k)
            combined[k] = combined[k]! + weight * delta[k]!;
        }
      }
      preOffsets = combined;
    }
    return {
      skin: skinInto(
        bones,
        new Float64Array(size),
        undefined,
        undefined,
        preOffsets,
      ),
      turnBack: turnBack(bones, vertices),
    };
  };
}
