import type {
  IAutoMovieBeatEndActorState,
  IAutoMovieContinuityTolerances,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import { facingAngleDeg } from "./facingAngleDeg";
import { sameMount } from "./sameMount";

/**
 * Compare one actor's translation, normalized facing angle and prior persistent
 * mount to its opening state.
 *
 * The boundary owner supplies admitted tolerances and matching node identity.
 *
 * A prior null mount imposes no incoming mount requirement; differences remain
 * advisory.
 *
 * Metre/degree overshoots and actor-qualified paths identify each warning.
 *
 * Fixed vector arithmetic and mount string comparisons cost bounded work apart
 * from text.
 *
 * AngleBetweenDeg and sameMount share these decisions for pairwise/film
 * callers.
 *
 * Only collector warnings remain; snapshots are borrowed without host state.
 */
export function compareContinuityActor(
  prev: IAutoMovieBeatEndActorState,
  open: IAutoMovieBeatEndActorState,
  path: string,
  tolerances: IAutoMovieContinuityTolerances,
  collector: IAutoMovieViolationCollector,
): void {
  const drift: number = length(
    subtract(open.transform.translation, prev.transform.translation),
  );
  if (drift > tolerances.position)
    collector.warn(
      "physics",
      `${path}.transform.translation`,
      `resume within ${tolerances.position} m of where the previous beat ended`,
      open.transform.translation,
      drift - tolerances.position,
    );

  const facingDeg: number = facingAngleDeg(prev.facing, open.facing);
  if (facingDeg > tolerances.facingDeg)
    collector.warn(
      "physics",
      `${path}.facing`,
      `resume within ${tolerances.facingDeg} deg of the previous beat's facing`,
      open.facing,
      facingDeg - tolerances.facingDeg,
    );

  if (prev.mount !== null && !sameMount(prev.mount, open.mount))
    collector.warn(
      "physics",
      `${path}.mount`,
      `keep riding "${prev.mount.parent}"'s "${prev.mount.bone}" the rider ended the previous beat mounted on`,
      open.mount,
    );
}
