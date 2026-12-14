import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePoses,
} from "@automovie/interface";

export function prepareLinearizePhysicalTargetRows(
  rows: readonly IAutoMovieLinearizePhysicalTargetRows.IRows[],
): (
  accepted: IAutoMoviePoses,
) => (probe: IAutoMoviePoses, moved?: readonly string[]) => number[] {
  return (accepted: IAutoMoviePoses) => {
  /*
   * Freeze local witnesses once and differentiate only rows affected by the
   * probed joint subtree. Every row remains present, including invariant self
   * distances.
   */
    const models: ((probe: IAutoMoviePoses) => number[])[] = rows.map(
    (
      row: IAutoMovieLinearizePhysicalTargetRows.IRows,
    ): ((probe: IAutoMoviePoses) => number[]) => row.linearize(accepted),
  );
    const baseline: number[][] = models.map(
      (model: (probe: IAutoMoviePoses) => number[]): number[] =>
        model(accepted),
    );
    return (probe: IAutoMoviePoses, moved?: readonly string[]): number[] =>
    rows.flatMap(
      (
        row: IAutoMovieLinearizePhysicalTargetRows.IRows,
        index: number,
      ): number[] => {
        if (moved === undefined) return models[index]!(probe);
        const affected: string[] = row.bones.filter((bone: string): boolean =>
          moved.includes(bone),
        );
        return !affected.length ||
          (row.rigidInvariant && affected.length === row.bones.length)
          ? baseline[index]!
          : models[index]!(probe);
      },
    );
  };
}
