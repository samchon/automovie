import type { IAutoMovieHumanTrunkTape } from "@automovie/interface";

export function parent(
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
