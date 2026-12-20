import { AutoMovieGeometryHingedArmSwivel } from "../../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { IHingedSwivelSweptBranch } from "./IHingedSwivelSweptBranch";
import type { IHingedSwivelSweptFirstResult } from "./IHingedSwivelSweptFirstResult";

const HINGED_SWIVEL_SWEEP_STEP = AutoMovieGeometryHingedArmSwivel.STEP;

/**
 * The first candidate the sweep scores, in branch and step order: the first
 * step whose swivels within two steps of it are not all refused.
 * Parameter branches: The branches, in the sweep's order.
 * Returns: That candidate, listed at its branch's step, and whether a step
 * before it was refused; no candidate when every step of every branch is
 * refused.
 */
export function firstHingedSwivelSweptCandidate<T>(
  branches: readonly IHingedSwivelSweptBranch<T>[],
): IHingedSwivelSweptFirstResult<T> {
  let skipped: boolean = false;
  for (const branch of branches)
    for (let step: number = 0; step * HINGED_SWIVEL_SWEEP_STEP < 360; ++step) {
      const angle: number = step * HINGED_SWIVEL_SWEEP_STEP;
      if (
        branch.refused !== null &&
        branch.refused(
          angle - 2 * HINGED_SWIVEL_SWEEP_STEP,
          angle + 2 * HINGED_SWIVEL_SWEEP_STEP,
        )
      ) {
        skipped = true;
        continue;
      }
      const candidate: T = branch.steps[step] ?? branch.probe(angle);
      branch.steps[step] = candidate;
      return { candidate, skipped };
    }
  return { candidate: null, skipped };
}
