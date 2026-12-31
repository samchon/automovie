import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** Whether the clock has shown a reader of a path that was left out. A body that falls can meet the one on it. */
export function readsOmitted(
  skipped: ReadonlySet<number>,
  { demand }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "demand">,
): boolean {
  return demand !== undefined && demand.statements.some((index) => skipped.has(index));
}
