import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieStaging,
} from "@automovie/interface";

/**
 * The declared staging without the places in its source.
 *
 * Its type still promises such places. No service reads one, because a line that
 * moves must not change a result, and a finding names its place by segments.
 */
export function readStaging(
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging>,
  includeReport: boolean = true,
): IAutoMovieStaging {
  const end = member.field("end")?.value;
  const gravity = member.field("gravity")?.value;
  const report = includeReport ? member.field("report")?.value : undefined;
  const staging: IAutoMovieCompilerQueryContext.IData<IAutoMovieStaging> = {
    type: "staging",
    id: member.id,
    bodies: occurrences(member.child("bodies")!),
    statements: occurrences(member.child("statements")!),
    tolerance: member.field("tolerance")!.value,
    gravity: gravity ?? { x: 0, y: 0, z: 0 },
    clearance: member.field("clearance")!.value,
    ...(end === undefined ? {} : { end }),
    ...(report === undefined ? {} : { report }),
  };
  return staging as unknown as IAutoMovieStaging;
}

/** Track order and absences without retaining a projection in a solver input. */
function occurrences<Row>(
  list: IAutoMovieCompilerQueryContext.IProjection<readonly Row[]>,
): readonly IAutoMovieCompilerQueryContext.IData<Row>[] {
  const length: number = list.child("length")!.value;
  const rows: IAutoMovieCompilerQueryContext.IData<Row>[] = new Array(length);
  for (let index: number = 0; index < length; ++index) {
    const row: IAutoMovieCompilerQueryContext.IProjection<Row> | undefined = list.child(index);
    if (row) rows[index] = row.value;
  }
  return rows;
}
