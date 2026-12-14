import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

export function prepareMorphedPositions(
  mesh: IAutoMovieMesh,
): (
  morphWeights: readonly (number | undefined)[] | undefined,
) => readonly number[] {
  return (
    morphWeights: readonly (number | undefined)[] | undefined,
  ): readonly number[] => {
    const positions: number[] = [...mesh.positions];
    if (morphWeights === undefined) return positions;
    (mesh.targets ?? []).forEach(
      (target: IAutoMovieMeshMorphTarget, at: number): void => {
        const weight: number = morphWeights[at] ?? 0;
        if (weight === 0) return;
        for (let i: number = 0; i < positions.length; ++i)
          positions[i] = positions[i]! + weight * target.positions[i]!;
      },
    );
    return positions;
  };
}
