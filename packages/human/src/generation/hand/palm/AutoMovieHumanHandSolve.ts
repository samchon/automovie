import type {
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandSkinTargets,
  IAutoMovieHumanHandSolve,
  IAutoMovieHumanHandWrist,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanHandSolve } from "../../../internal/hand/hand-solve/humanHandSolve";

/**
 * The hand's three scales and the wrist's circle, each solved at its measure's
 * site (ANSUR II and ISO 7250-1 definitions): along the hand so the middle
 * finger's webs stand the palm length from stylion, across it so the knuckles'
 * section spans the breadth, through it so that section's hull measures the
 * hand tape, and the wrist's circle so the forearm's section at stylion
 * measures the wrist tape.
 */
export namespace AutoMovieHumanHandSolve {
  /**
   * Solve the hand's scales and the wrist's circle at their measurement sites
   * (ANSUR II and ISO 7250-1 definitions), in rounds: each scale moves by its
   * measure's ratio to its input, and the measures barely couple.
   *
   * @param targets What the knuckle section read on the chains must measure
   *   for the meshed skin to measure the breadth and the hand tape (see
   *   {@link skinTargets}); absent, the inputs themselves.
   * @param diagnostics The list a round records into when the knuckle plane
   *   misses the palm; the scales then keep their value for that round.
   */
  export function solve<A extends IAutoMovieHumanHandWrist>(
    hand: IAutoMovieHumanHandForm,
    given: IAutoMovieHumanHandMeasures,
    circumference: number,
    wristTape: number,
    makeArm: IAutoMovieHumanHandSolve.SolveMakeArm<A>,
    targets?: IAutoMovieHumanHandSkinTargets.ISkinTargetsResult,
    diagnostics?: IAutoMovieLoftContract.IDiagnostic[],
  ): IAutoMovieHumanHandSolve.ISolved<A> {
    return humanHandSolve<A>(
      hand,
      given,
      circumference,
      wristTape,
      makeArm,
      targets,
      diagnostics,
    );
  }
}
