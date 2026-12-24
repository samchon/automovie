import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieModel,
} from "@automovie/interface";

/** Every joint of a placed model that playback addresses, with its kind. */
export function listPlacementJoints(
  model: IAutoMovieModel | undefined,
): { name: string; kind: string }[] {
  const skeleton: IAutoMovieModel["skeleton"] = model?.skeleton ?? null;
  return [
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
