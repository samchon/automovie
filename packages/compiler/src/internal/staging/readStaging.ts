import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

const DEFAULT_GRAVITY: IAutoMovieVector3 = Object.freeze({ x: 0, y: 0, z: 0 });

/**
 * The declared staging without the places in its source.
 *
 * Its type still promises such places. No service reads one, because a line that
 * moves must not change a result, and a finding names its place by segments.
 *
 * Projected declaration fields returned frozen by `projectMember` are guaranteed
 * deeply pure immutable; when every field of the assembled staging is deeply
 * immutable, the outer shell and its row lists are frozen and optionally reported
 * to `markImmutable` so downstream `versionOf`, `ownInput`, and `measureValue`
 * reuse their encodings without re-walking or re-cloning.
 */
export function readStaging(
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging>,
  includeReport: boolean = true,
  markImmutable?: (item: object) => void,
): IAutoMovieStaging {
  const end = member.field("end")?.value;
  const gravity = member.field("gravity")?.value ?? DEFAULT_GRAVITY;
  const report = includeReport ? member.field("report")?.value : undefined;
  const tolerance = member.field("tolerance")!.value;
  const clearance = member.field("clearance")!.value;
  const bodies = occurrences(member.child("bodies")!, markImmutable);
  const statements = occurrences(member.child("statements")!, markImmutable);
  const staging: IAutoMovieCompilerQueryContext.IData<IAutoMovieStaging> = {
    type: "staging",
    id: member.id,
    bodies,
    statements,
    tolerance,
    gravity,
    clearance,
    ...(end === undefined ? {} : { end }),
    ...(report === undefined ? {} : { report }),
  };
  if (
    Object.isFrozen(bodies) &&
    Object.isFrozen(statements) &&
    isDeeplyImmutable(tolerance) &&
    isDeeplyImmutable(gravity) &&
    isDeeplyImmutable(clearance) &&
    isDeeplyImmutable(end) &&
    isDeeplyImmutable(report)
  ) {
    Object.freeze(staging);
    markImmutable?.(staging);
  }
  return staging as unknown as IAutoMovieStaging;
}

/** Track order and absences without retaining a projection in a solver input. */
function occurrences<Row>(
  list: IAutoMovieCompilerQueryContext.IProjection<readonly Row[]>,
  markImmutable?: (item: object) => void,
): readonly IAutoMovieCompilerQueryContext.IData<Row>[] {
  const length: number = list.child("length")!.value;
  const rows: IAutoMovieCompilerQueryContext.IData<Row>[] = new Array(length);
  let pure: boolean = true;
  for (let index: number = 0; index < length; ++index) {
    const row: IAutoMovieCompilerQueryContext.IProjection<Row> | undefined = list.child(index);
    if (row) {
      const value = row.value;
      rows[index] = value;
      if (pure && !isDeeplyImmutable(value)) pure = false;
    }
  }
  if (pure) {
    Object.freeze(rows);
    markImmutable?.(rows);
  }
  return rows;
}

/** Projected values from `projectMember` are frozen if and only if deeply pure immutable. */
function isDeeplyImmutable(value: unknown): boolean {
  return value === null || typeof value !== "object" || Object.isFrozen(value);
}
