import type {
  AutoMovieHumanoidBone,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieImportedNodeBoneMapping,
} from "@automovie/interface";

import { claimHumanoidBones } from "../gltf/rig/claimHumanoidBones";

/**
 * Suggests a slot only if exactly one node claims it under the naming convention
 * that fits the hierarchy best.
 */
export function motionNameMap(
  nodes: readonly IAutoMovieExternalMotionNodeInspection[],
): IAutoMovieImportedNodeBoneMapping[] {
  const places: Map<string, number> = new Map(
    nodes.map(
      (
        { id }: IAutoMovieExternalMotionNodeInspection,
        place: number,
      ): [string, number] => [id, place],
    ),
  );
  const claims: Map<AutoMovieHumanoidBone, number[]> = claimHumanoidBones(
    nodes.map(
      ({ name }: IAutoMovieExternalMotionNodeInspection): string | null => name,
    ),
    nodes.map(
      ({ parent }: IAutoMovieExternalMotionNodeInspection):
        | number
        | undefined => (parent === null ? undefined : places.get(parent)),
    ),
  );
  return [...claims]
    .filter(
      ([, claimants]: [AutoMovieHumanoidBone, number[]]): boolean =>
        claimants.length === 1,
    )
    .map(
      ([bone, [place]]: [
        AutoMovieHumanoidBone,
        number[],
      ]): IAutoMovieImportedNodeBoneMapping => ({
        node: nodes[place!]!.id,
        bone,
      }),
    );
}
