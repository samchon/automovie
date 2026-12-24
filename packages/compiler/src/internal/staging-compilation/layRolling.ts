import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsSurfaceRolling } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import type { IRollingPlan } from "./IRollingPlan";
import type { ITimed } from "./ITimed";
import { foldAll } from "./foldAll";
import { leadsOfRolling } from "./leadsOfRolling";
import { locateFindings } from "./locateFindings";

/**
 * Lay what follows from rolling over a finished movement.
 *
 * It is a closed form of all that lies below it, made anew each time and never added to an older
 * one. So it has to be the last thing that is laid. Whatever reads or corrects the movement
 * then finds the wheels turned.
 *
 * @param pieces The movement of all bodies without any rolling, with a place for each root.
 */
export function layRolling(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  plan: IRollingPlan = leadsOfRolling(timed),
): IAutoMovieStagingResult<IRolledMovement> {
  const { passes, staging } = timed;
  const findings: IPasses.IFinding[] = [];
  let all: readonly IAutoMovieResolvedPieces[] = pieces;
  for (const layer of plan.layers) {
    const rolled = locateFindings(
      staging,
      staging.statements,
      AutoMovieKinematicsSurfaceRolling.roll({ staging, pieces: all, ...layer }),
    );
    if (!rolled.success) findings.push(...rolled.errors);
    findings.push(...(rolled.warnings ?? []));
    const { corrections } = rolled.value;
    if (corrections.length === 0) continue;
    const sum: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
      passes,
      all,
      corrections,
      staging.staging.tolerance,
    );
    if (!sum.success) return sum;
    all = sum.value;
  }
  return { success: true, value: { pieces: all, findings } };
}

/** A movement in which everything that rolls does so. */
interface IRolledMovement {
  /** The same array when nothing rolls. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** What is wrong with it, to be told once for the movement that is played. */
  readonly findings: readonly IPasses.IFinding[];
}
