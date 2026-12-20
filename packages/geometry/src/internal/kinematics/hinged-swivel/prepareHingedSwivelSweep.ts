import { AutoMovieGeometryHingedArmSwivel } from "../../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { IHingedSwivelSweepFixed } from "./IHingedSwivelSweepFixed";
import type { IHingedSwivelSweepResult } from "./IHingedSwivelSweepResult";
import type { IHingedSwivelSweptBranch } from "./IHingedSwivelSweptBranch";

const HINGED_SWIVEL_SWEEP_STEP = AutoMovieGeometryHingedArmSwivel.STEP;

/**
 * Prepare the sweep's choice over the branches, in their order.
 *
 * A step is skipped when the swivels within two steps of it are refused, and
 * a step whose bracket (a step either way) is refused, or one of whose
 * neighbours was skipped, is not refined. Every local minimum of the scored
 * steps is refined, not only the best step: a legal sliver narrower than one
 * step shows in the sweep only as a dip of the overshoot, and of two basins
 * the one that is truly better must win, not the one whose sample fell nearer
 * its bottom. A step level with both neighbours has nothing to refine. The
 * first scored candidate ends the search when the caller's certificate
 * accepts it (`certified`).
 * Parameter fixed: The candidate order; the refinement; the first candidate's
 * certificate when the caller has one.
 * Returns: A reader of the branches with their scorers, the search's lists and
 * refusals: the chosen candidate, none when every step is refused, and whether
 * any step was refused before the search ended.
 */
export function prepareHingedSwivelSweep<T>(
  fixed: IHingedSwivelSweepFixed<T>,
): (
  branches: readonly IHingedSwivelSweptBranch<T>[],
) => IHingedSwivelSweepResult<T> {
  const { better, refine, certified }: IHingedSwivelSweepFixed<T> = fixed;
  return (
    branches: readonly IHingedSwivelSweptBranch<T>[],
  ): IHingedSwivelSweepResult<T> => {
    let chosen: T | null = null;
    let skipped: boolean = false;
    let opening: boolean = true;
    for (const branch of branches) {
      const swept: (T | null)[] = [];
      for (let step: number = 0; step * HINGED_SWIVEL_SWEEP_STEP < 360; ++step) {
        const angle: number = step * HINGED_SWIVEL_SWEEP_STEP;
        const out: boolean =
          branch.refused !== null &&
          branch.refused(
            angle - 2 * HINGED_SWIVEL_SWEEP_STEP,
            angle + 2 * HINGED_SWIVEL_SWEEP_STEP,
          );
        if (out) {
          skipped = true;
          swept.push(null);
          continue;
        }
        const candidate: T = branch.steps[step] ?? branch.probe(angle);
        branch.steps[step] = candidate;
        if (opening && certified !== undefined && certified(candidate))
          return { chosen: candidate, skipped };
        opening = false;
        swept.push(candidate);
      }
      for (let step: number = 0; step < swept.length; ++step) {
        const at: T | null = swept[step]!;
        if (at === null) continue;
        const before: T | null =
          swept[(step + swept.length - 1) % swept.length]!;
        const after: T | null = swept[(step + 1) % swept.length]!;
        if (chosen === null || better(at, chosen)) chosen = at;
        if (before === null || after === null) continue;
        if (
          branch.refused !== null &&
          branch.refused(
            step * HINGED_SWIVEL_SWEEP_STEP - HINGED_SWIVEL_SWEEP_STEP,
            step * HINGED_SWIVEL_SWEEP_STEP + HINGED_SWIVEL_SWEEP_STEP,
          )
        )
          continue;
        if (better(before, at) || better(after, at)) continue;
        if (!better(at, before) && !better(at, after)) continue;
        const least: T =
          branch.refined[step] ??
            refine(branch.probe, step * HINGED_SWIVEL_SWEEP_STEP);
        branch.refined[step] = least;
        if (better(least, chosen)) chosen = least;
      }
    }
    return { chosen, skipped };
  };
}
