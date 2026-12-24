import type { IAutoMovieConstructionDiagnostic } from "../../construction/assembly/IAutoMovieConstructionDiagnostic";

/**
 * What a jaw pose asks of a prepared realistic Human: the jaw joint's
 * flexion and the weights of the ARKit jaw channels that move it aside and
 * forward.
 */
export interface IAutoMovieHumanJawArticulation {
  /** The jaw joint's flexion, degrees, from the pose's opening. */
  flexion: number;

  /**
   * `jawForward` weight, from the pose's protrusion.
   *
   * @minimum 0
   * @maximum 1
   */
  jawForward: number;

  /**
   * `jawLeft` weight, from a lateral excursion to the left.
   *
   * @minimum 0
   * @maximum 1
   */
  jawLeft: number;

  /**
   * `jawRight` weight, from a lateral excursion to the right.
   *
   * @minimum 0
   * @maximum 1
   */
  jawRight: number;

  /**
   * Each part of the pose that the jaw does not reach. The values then hold the
   * nearest reached place. Absent when the jaw reaches all of it.
   */
  readonly diagnostics?: readonly IAutoMovieConstructionDiagnostic[];
}
