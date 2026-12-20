import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { IHingedSwivelScore } from "../kinematics/hinged-swivel/IHingedSwivelScore";
import { orderedMinimum } from "../numeric-search/orderedMinimum";
import { SWIVEL_REFINE_LIMIT } from "./SWIVEL_REFINE_LIMIT";
import { swivelProposal } from "./swivelProposal";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const HINGED_SWIVEL_GOLDEN = AutoMovieGeometryHingedArmSwivel.GOLDEN;
const HINGED_SWIVEL_SWEEP_STEP = AutoMovieGeometryHingedArmSwivel.STEP;

/**
 * Prepare the refinement of one swivel bracket, `half` either way of `angle` (one step unless a
 * continued fit spans more, `AutoMovieGeometryHingedArmSwivel.reach`), by Brent's method
 * for a bracketed one-dimensional extremum (Brent 1973, "Algorithms for
 * Minimization without Derivatives", chapter 5, `localmin`;
 * `orderedMinimum`), under the caller's complete candidate order.
 *
 * Brent keeps the bracket by the order's comparisons, so on a swivel score
 * that is unimodal in the bracket it holds the same least candidate golden
 * section does, and its parabolic proposals, fitted through each candidate's
 * exact deviation where it is legal and its overshoot past every deviation
 * where it is not, reach it in fewer probes where the score is smooth; where
 * it is not, Brent takes golden steps. It stops when the bracket is no wider
 * than golden section's after `passes` passes, `2 half GOLDEN^passes`, so the
 * answer lies as near the least candidate as golden section's did. The
 * returned candidate is one of the probes.
 * Parameter better: Whether the first candidate is strictly ahead of the second.
 * Parameter passes: The golden-section passes whose bracket width the search
 * reaches, including a near fit's tolerance-derived count.
 * Parameter half: The bracket's half-width, degrees; one step when absent.
 * Returns: A reader of the actual scorer at a swivel angle, degrees, and the
 * centre of the bracket: the best candidate probed.
 */
export function prepareRefineHingedSwivel<T extends IHingedSwivelScore>(
  better: (a: T, b: T) => boolean,
  passes: number,
  half: number = HINGED_SWIVEL_SWEEP_STEP,
): (probe: (angle: number) => T, angle: number) => T {
  // Brent's search stops once its bracket is at most four times its
  // tolerance, so a quarter of golden section's final width keeps it no wider.
  const width: number = 2 * half * powBinary64(HINGED_SWIVEL_GOLDEN, passes);
  return (probe: (angle: number) => T, angle: number): T =>
    orderedMinimum<T>({
      probe,
      better,
      value: swivelProposal,
      low: angle - half,
      high: angle + half,
      tolerance: width / 4,
      limit: SWIVEL_REFINE_LIMIT,
    });
}
