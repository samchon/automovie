import type { IAutoMovieMotionHumanSupportCarry, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * What `prepare` gives of an aim: the carried posture re-aimed and the
 * admission of the act.
 */
export interface IPrepared {
  /*
   * A carried posture re-aimed: the arms' goals turned by the correction's yaw
   * about the vertical through the root and raised by its rise about the
   * pivot, the trunk twisted by as much of the yaw as its axial range holds
   * (`prepareTaken`). Contact and task-limit offsets stay in the end joint's
   * frame while only the asked world frame turns.
   * Parameter carry: The support's carry since the act's start.
   * Parameter posture: The posture already carried
   * (`HumanSupportCarry.posture`).
   * Returns: The re-aimed posture.
   */
  posture(
    carry: IAutoMovieMotionHumanSupportCarry.ICarry,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture;

  /*
   * Refuse an aim whose arms would present the line further off the trunk's
   * facing than `aim.arms` at some frame of the act. The presentation gave
   * the arms the line's bearing at the start less the trunk's turn it
   * planned; each frame adds what the trunk cannot take of that frame's
   * correction.
   * Parameter made: The carried posture at a second of the act, before the
   * aim re-takes it.
   * Parameter carry: The support's carry since the act's start, at a second of
   * it.
   * Parameter end: The act's seconds.
   * On `target`, with the arms' angle and their bound,
   * when a frame's arms present past it.
   * When the range-of-motion table gives the chest or the spine
   * no twist.
   */
  check(
    made: (t: number) => IAutoMovieMotionHumanPosture,
    carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry,
    end: number,
  ): void;
}
