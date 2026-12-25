import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/**
 * Determine statically whether a staging inspects drawn-surface clearance offsets
 * (`link.drawn`).
 *
 * Only shared staging clearance (`staging.clearance !== null`) and `meeting`
 * statements with `law.type === "clear"` read `link.drawn`. When neither is
 * present, rig reading may skip scene mesh tessellation (`rigReading.drawn`).
 */
export function stagingNeedsDrawn(staging: IAutoMovieStaging): boolean {
  if (staging.clearance !== null) return true;
  return hasClearMeeting(staging.statements);
}

function hasClearMeeting(
  statements: readonly IAutoMovieStagingStatement[],
): boolean {
  for (const statement of statements) {
    if (statement.type === "meeting" && statement.law.type === "clear")
      return true;
    if (statement.type === "group" && hasClearMeeting(statement.statements))
      return true;
    if (
      statement.type === "choice" &&
      statement.groups.some((group) => hasClearMeeting(group.statements))
    )
      return true;
    if (
      statement.type === "cycle" &&
      statement.members.some((member) => hasClearMeeting(member.statements))
    )
      return true;
  }
  return false;
}
