import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IInfluence } from "./IInfluence";
import type { IJointTransform } from "./IJointTransform";
import type { IVertexBlend } from "./IVertexBlend";
import { prepareBlendDualQuaternion } from "./prepareBlendDualQuaternion";
import { prepareBlendLinear } from "./prepareBlendLinear";
import { prepareInfluences } from "./prepareInfluences";
import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareMorphedPositions } from "./prepareMorphedPositions";

export function prepareSkinMesh(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  morphWeights?: readonly (number | undefined)[],
) => number[] {
  const skin: IAutoMovieMeshSkin | null = mesh.skin;
  if (skin === null)
    throw new Error("skinAutoMovieMesh needs a mesh with a skin");
  const transforms: (
    posed: readonly IAutoMovieResolvedBone[],
  ) => IJointTransform[] = prepareJointTransforms(skin.joints, rest);
  const vertices: readonly (readonly IInfluence[])[] =
    prepareInfluences(skin);
  const blend: IVertexBlend =
    skin.method === "dual-quaternion"
      ? prepareBlendDualQuaternion(vertices)
      : prepareBlendLinear(vertices);
  const morphed: (
    morphWeights: readonly (number | undefined)[] | undefined,
  ) => readonly number[] = prepareMorphedPositions(mesh);
  return (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
  ): number[] => {
    const joints: IJointTransform[] = transforms(posed);
    const positions: readonly number[] = morphed(morphWeights);
    const vertexCount: number = positions.length / 3;
    const output: number[] = new Array<number>(positions.length);
    for (let v: number = 0; v < vertexCount; ++v) {
      const moved: IAutoMovieVector3 = blend(joints, v, {
        x: positions[v * 3]!,
        y: positions[v * 3 + 1]!,
        z: positions[v * 3 + 2]!,
      });
      output[v * 3] = moved.x;
      output[v * 3 + 1] = moved.y;
      output[v * 3 + 2] = moved.z;
    }
    return output;
  };
}
