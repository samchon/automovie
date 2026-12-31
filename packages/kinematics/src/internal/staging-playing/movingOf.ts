import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** Ids of the bodies that move. One that is fixed moves where a statement states, moves or pushes it. */
export function movingOf({ staging, reads }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads">): readonly string[] {
  const stated: ReadonlySet<number> = new Set(
    reads.statements.flatMap(({ changes }) => Array.from(changes)),
  );
  return staging.bodies.flatMap(
    ({ id, fixed }, body) => (fixed && !stated.has(body) ? [] : [id]),
  );
}
