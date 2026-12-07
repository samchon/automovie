import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One member's walk to its new slot.
 */
export interface IWalk {
  /**
   * The member.
   */
  member: IAutoMovieMotionHumanEnsemble.IMember;

  /**
   * Where it stands at the word, world metres.
   */
  start: IAutoMovieVector3;

  /**
   * The slot it takes.
   */
  slot: number;

  /**
   * That slot at the word.
   */
  end: IAutoMovieMotionHumanFormation.ISlot;

  /**
   * Its travel's speed, metres per second.
   */
  speed: number;
}
