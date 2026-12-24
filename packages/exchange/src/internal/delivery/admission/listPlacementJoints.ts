import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieModel,
  IAutoMoviePropSpec,
} from "@automovie/interface";

/** Every joint of a placed model that playback addresses, with its kind. */
export function listPlacementJoints(
  model: IAutoMovieModel | undefined,
  prop: IAutoMoviePropSpec | undefined,
): { name: string; kind: string }[] {
  const skeleton: IAutoMovieModel["skeleton"] = model?.skeleton ?? null;
  return [
    ...(prop?.articulation?.nodes ?? []).map(
      ({ id }: { id: string }): { name: string; kind: string } => ({
        name: id,
        kind: "prop joint",
      }),
    ),
    ...(skeleton === null
      ? []
      : [
          {
            name: AutoMovieGeometryProductionModelOperations.motionRootNodeId,
            kind: "root",
          },
          ...skeleton.bones.map(
            ({ bone }: IAutoMovieBone): { name: string; kind: string } => ({
              name: bone,
              kind: "bone",
            }),
          ),
          ...(skeleton.helpers ?? []).map(
            ({ bone }: IAutoMovieHelperBone): { name: string; kind: string } => ({
              name: bone,
              kind: "helper",
            }),
          ),
        ]),
  ];
}
