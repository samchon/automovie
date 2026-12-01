import { bracketedMinimum } from "../../math/internal/bracketedMinimum";
import { AutoMovieEngineHingedArmSwivel } from "../AutoMovieEngineHingedArmSwivel";
import { hingedSwivelAhead } from "./hingedSwivelAhead";
import type { hingedSwivelBounded } from "./hingedSwivelBounded";

/*
 * Refine one swivel bracket, `half` either way of `angle` (one step unless a
 * continued fit spans more, `AutoMovieEngineHingedArmSwivel.reach`), by Brent's method
 * for a bracketed one-dimensional extremum (Brent 1973, "Algorithms for
 * Minimization without Derivatives", chapter 5, `localmin`;
 * `bracketedMinimum.ordered`), under the caller's complete candidate order.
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
 * Parameter probe: Actual scorer at a swivel angle, degrees.
 * Parameter better: Whether the first candidate is strictly ahead of the second.
 * Parameter angle: Centre of the bracket, degrees.
 * Parameter passes: The golden-section passes whose bracket width the search
 * reaches, including a near fit's tolerance-derived count.
 * Parameter half: The bracket's half-width, degrees; one step when absent.
 * Returns: The best candidate probed.
 */
export function refineHingedSwivel<T extends hingedSwivelBounded.IScore>(
  probe: (angle: number) => T,
  better: (a: T, b: T) => boolean,
  angle: number,
  passes: number,
  half: number = STEP,
): T {
  // Brent's search stops once its bracket is at most four times its
  // tolerance, so a quarter of golden section's final width keeps it no wider.
  const width: number = 2 * half * GOLDEN ** passes;
  return bracketedMinimum.ordered<T>({
    probe,
    better,
    value: (candidate: T): number =>
      hingedSwivelAhead.legal(candidate)
        ? hingedSwivelAhead.exact(candidate)
        : ILLEGAL + candidate.overshoot,
    low: angle - half,
    high: angle + half,
    tolerance: width / 4,
    limit: LIMIT,
  });
}

/*
 * The original articulation's fixed swivel step, degrees.
 */
const STEP: number = AutoMovieEngineHingedArmSwivel.STEP;

/*
 * The golden-section contraction factor of the passes a caller counts.
 */
const GOLDEN: number = AutoMovieEngineHingedArmSwivel.GOLDEN;

/*
 * Where an illegal candidate's proposal value starts: above any deviation, so
 * a parabola through legal candidates never prefers an illegal one.
 */
const ILLEGAL: number = 1e9;

/*
 * The most probes of one refinement: Brent takes at most about twice golden
 * section's probes to the same width, and golden section's own count for the
 * deepest tolerance a near fit asks is far below this.
 */
const LIMIT: number = 200;
