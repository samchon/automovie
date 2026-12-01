import type { AutoMovieEngineHingedArmSwivel } from "../AutoMovieEngineHingedArmSwivel";
import type { IHingedArmScored } from "./IHingedArmScored";

/*
 * Completed work on one unchanged branch, shared only with the full fallback.
 */
export interface IHingedArmSweep {
  /*
   * This branch's unchanged degree-valued swivel poser.
   */
  posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult;

  /*
   * The actual scorer under that poser and this solve's unchanged policy.
   */
  probe: (angle: number) => IHingedArmScored;

  /*
   * Completed coarse candidates, indexed by their original sweep step.
   */
  steps: (IHingedArmScored | undefined)[];

  /*
   * Final actual candidate of each already-refined original step bracket.
   */
  refined: (IHingedArmScored | undefined)[];

  /*
   * The caller's certified refusal of swivel intervals on this branch
   * (`excluded`), built at its first reading and read by every later stage of
   * the solve; absent until then or when the caller has none.
   */
  refused?: (low: number, high: number) => boolean;

  /*
   * The caller's certified lower bound of the deviation over swivel intervals
   * on this branch (`bound`), built at its first reading; absent until then
   * or when the caller has none.
   */
  bound?: (low: number, high: number) => number;
}
