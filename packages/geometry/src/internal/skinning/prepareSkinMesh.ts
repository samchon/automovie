import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinMeshInto } from "./prepareSkinMeshInto";

export function prepareSkinMesh(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  morphWeights?: readonly (number | undefined)[],
) => number[] {
  const into: ReturnType<typeof prepareSkinMeshInto> = prepareSkinMeshInto(
    mesh,
    rest,
  );
  const scratch: Float64Array = new Float64Array(mesh.positions.length);
  return (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
  ): number[] => {
    into(posed, scratch, morphWeights);
    const output: number[] = new Array<number>(scratch.length);
    for (let i: number = 0; i < scratch.length; ++i) output[i] = scratch[i]!;
    return output;
  };
}
