import type { AutoMovieEngineHingedArmSwivel } from "../AutoMovieEngineHingedArmSwivel";
import type { IHingedArmScored } from "./IHingedArmScored";

/*
 * One bend branch of the least shortfall, prepared for the solve's stages.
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
   * The steps this one search has scored, by sweep step.
   */
  steps: (IHingedArmScored | undefined)[];

  /*
   * The refinements this one search has made, by the step whose bracket they
   * refine.
   */
  refined: (IHingedArmScored | undefined)[];

  /*
   * The bound of each admitted step's bracket this one search has read, by
   * sweep step.
   */
  brackets: (number | undefined)[];

  /*
   * The own bound of each step this one search has read, by sweep step.
   */
  owns: (number | undefined)[];

  /*
   * The caller's certified refusal of swivel intervals on this branch
   * (`excluded`); null when the caller has none.
   */
  refused: ((low: number, high: number) => boolean) | null;
}
