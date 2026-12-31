import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** Whether the written motion itself supplies the report's pre-correction motion. */
export function isLaidMotion(
  movement: AutoMovieKinematicsStepPlaying.IMovement,
  loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[],
): boolean {
  return loose.length === 0 && movement.corrections.length === 0 && movement.raised.length === 0;
}
