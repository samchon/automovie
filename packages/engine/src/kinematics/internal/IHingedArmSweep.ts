import type { AutoMovieEngineHingedArmSwivel } from "../AutoMovieEngineHingedArmSwivel";
import type { IHingedArmScored } from "./IHingedArmScored";

/*
 * One bend branch of the least shortfall, prepared for the solve's stages, with
 * the steps its sweeps have scored.
 */
export interface IHingedArmSweep {
  /*
   * Its index among `AutoMovieEngineHingedArmSwivel.branches`.
   */
  branch: number;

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
   * (`excluded`); null when the caller has none.
   */
  refused: ((low: number, high: number) => boolean) | null;
}
