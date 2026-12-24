import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";
import { prepareHumanSkinTurnBack } from "./prepareHumanSkinTurnBack";

/**
 * Prepare the skin of a head whose jaw alone turns, for shapes that are read in
 * the pose and stored before the skin's turn.
 *
 * @param input The bound skin without targets, the skeleton at rest with its
 *   resolvers, and the vertices whose turn can be asked back.
 */
export function prepareHumanJawPose(input: {
  mesh: IAutoMovieMesh;
  skeleton: IAutoMovieSkeleton;
  restBones: readonly IAutoMovieResolvedBone[];
  resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[];
  follow: (pose: IAutoMoviePose) => IAutoMoviePose;
  vertices: Iterable<number>;
}): NonNullable<IHumanMouthTargetInput["jaw"]>["pose"] {
  const { mesh, skeleton, restBones, resolve, follow }: typeof input = input;
  const vertices: number[] = [...new Set(input.vertices)];
  const turnBack: ReturnType<typeof prepareHumanSkinTurnBack> =
    prepareHumanSkinTurnBack(mesh, restBones, skeleton.helpers);
  // The pose alone decides these offsets, whatever targets the skin carries.
  const offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(
          mesh,
          restBones,
          skeleton.helpers,
        );
  return (
    flexion: number,
    targets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[],
  ) => {
    const pose: IAutoMoviePose = follow({
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "jaw", flexion, abduction: 0, twist: 0 }],
    });
    const bones: readonly IAutoMovieResolvedBone[] = resolve(pose);
    const helpers: readonly IAutoMovieHelperPose[] | undefined = pose.helpers;
    return {
      skin: AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, targets: targets.map(([target]): IAutoMovieMeshMorphTarget => target) },
        restBones,
        skeleton.helpers,
      )(
        bones,
        new Float64Array(mesh.positions.length),
        targets.map(([, weight]): number => weight),
        helpers,
        undefined,
        offsets?.(bones, helpers),
      ),
      turnBack: turnBack(bones, helpers, vertices),
    };
  };
}
