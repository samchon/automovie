import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** List all relations of a staging as if both sides led, so that a common mass counts each body that it ever holds. */
export function joinedRelations(
  { statements }: IAutoMovieResolvedStaging,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  return statements.flatMap(
    ({ statement, frames }) => (statement.type === "relation"
      ? [{ a: frames[0]!, b: frames[1]!, lead: 1 / 2 }]
      : []),
  );
}
