import { AutoMovieGeometryAffordanceAdmissionOperations } from "@automovie/geometry";
import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

const prepareInterpolateAffordanceTravel = AutoMovieGeometryAffordanceAdmissionOperations.prepareInterpolateAffordanceTravel;
const readFollowedTable = AutoMovieGeometryAffordanceAdmissionOperations.readFollowedTable;

/** Prepare the fixed segments of a forward articulation coupling. */
export function prepareAffordanceFollowedTravel(
  follows: IAutoMovieAffordanceCoupling,
): (leader: number) => number {
  if (follows.type === "ratio") {
    const { ratio } = follows;
    return (leader) => ratio * leader;
  }
  const table: readonly IAutoMovieAffordanceCoupling.IPoint[] =
    follows.table.map(({ leader, follower }) => ({ leader, follower }));
  const segments = table.slice(1).map(({ leader, follower }, i) => {
    const previous = table[i]!;
    return prepareInterpolateAffordanceTravel(
      previous.leader,
      leader,
      previous.follower,
      follower,
    );
  });
  return (leader) => readFollowedTable(table, leader, segments);
}
