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
  const report = includeReport ? member.field("report")?.value : undefined;
  const staging: IAutoMovieCompilerQueryContext.IData<IAutoMovieStaging> = {
    type: "staging",
    id: member.id,
    bodies: member.field("bodies")!.value,
    statements: member.field("statements")!.value,
    tolerance: member.field("tolerance")!.value,
    gravity: member.field("gravity")!.value,
    clearance: member.field("clearance")!.value,
    ...(end === undefined ? {} : { end }),
    ...(report === undefined ? {} : { report }),
  };
  return staging as unknown as IAutoMovieStaging;
}
