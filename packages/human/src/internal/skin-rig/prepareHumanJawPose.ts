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
  // The pose alone decides these offsets, whatever targets the skin carries.
  const offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest);
  return (
    flexion: number,
    targets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[],
  ) => {
    const bones: readonly IAutoMovieResolvedBone[] = place([
      { coordinate: { of: "jaw", axis: "flexion" }, value: flexion },
    ]).bones;
    return {
      skin: AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, targets: targets.map(([target]): IAutoMovieMeshMorphTarget => target) },
        rest,
      )(
        bones,
        new Float64Array(mesh.positions.length),
        targets.map(([, weight]): number => weight),
        undefined,
        undefined,
        offsets?.(bones),
      ),
      turnBack: turnBack(bones, vertices),
    };
  };
}
