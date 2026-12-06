import type { IAutoMovieHumanTrunkTape } from "@automovie/interface";

/**
 * Project one actual parent cut into tape points and matching provenance
 * without solving or constructing the parent again.
 */
export function humanTrunkTapeParent(
  name: string,
  records: IAutoMovieHumanTrunkTape.ParentRecords,
): NonNullable<IAutoMovieHumanTrunkTape.IInput["parents"]>[number] {
  if (!records.success) return { name, points: records };
  return {
    name,
    points: {
      success: true,
      value: records.value.map(
        (row: IAutoMovieHumanTrunkTape.IParentRecordsItem): [number, number] =>
          row.point,
      ),
    },
    provenance: records.value.map(
      (
        row: IAutoMovieHumanTrunkTape.IParentRecordsItem,
      ): IAutoMovieHumanTrunkTape.IInputParentProvenanceItem => ({
        station: row.station,
        phase: row.phase,
      }),
    ),
  };
}
