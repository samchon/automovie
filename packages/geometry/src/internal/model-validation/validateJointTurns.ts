import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointTurn,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Report the turns that no pose can be completed with: a joint that the skeleton
 * lacks, an angle that leads itself, and rows that are missing, not finite or not
 * rising.
 */
export function validateJointTurns(
  skeleton: Pick<IAutoMovieSkeleton, "bones" | "turns">,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const present: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    skeleton.bones.map(({ bone }): AutoMovieHumanoidBone => bone),
  );
  (skeleton.turns ?? []).forEach(({ bone, axis, by, rows }: IAutoMovieJointTurn, i): void => {
    const own: string = `${path}.turns[${i}]`;
    if (!present.has(bone))
      collector.push("type", `${own}.bone`, "a bone of the skeleton", bone);
    if (axis === by)
      collector.push("type", `${own}.by`, `another angle than ${axis}`, by);
    if (rows.length === 0)
      collector.push("range", `${own}.rows`, "at least one row", rows);
    rows.forEach(({ at, turn }: IAutoMovieJointTurn.IRow, row): void => {
      if (!Number.isFinite(at) || (row > 0 && at <= rows[row - 1]!.at))
        collector.push("range", `${own}.rows[${row}].at`, "a finite angle above that of the row before", at);
      if (!Number.isFinite(turn))
        collector.push("range", `${own}.rows[${row}].turn`, "a finite angle", turn);
    });
  });
}
