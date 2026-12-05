import type { IAutoMovieMotionHumanSupportCarry, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** A prepared aim's posture reader and admission. */
export interface IPrepared {
  /**
   * Re-aim a posture already carried by the support.
   *
   * Goals held on a bone keep their place; only free arm goals turn.
   */
  posture(
    carry: IAutoMovieMotionHumanSupportCarry.ICarry,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture;

  /**
   * Refuse an act whose arms present the line past `aim.arms` at some frame.
   *
   * @param made The carried posture at a second, before the aim re-takes it.
   * @param end The act's seconds.
   * @throws {AutoMovieMotionHumanRefusal} On `target`, with the arms' angle and bound.
   */
  check(
    made: (t: number) => IAutoMovieMotionHumanPosture,
    carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry,
    end: number,
  ): void;
}
