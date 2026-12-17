import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanStrikingRecord } from "../templates/activity/IAutoMovieMotionHumanStrikingRecord";

/** A capsule that strikes, carried by a bone or by a prop it holds. */
export interface IAutoMovieMotionHumanPreparedWeapon {
  /** Its name, unique in the motion. */
  id: string;

  /** The bone that carries it. */
  bone: AutoMovieHumanoidBone;

  /** The held prop it belongs to; the bone's own flesh when absent. */
  prop?: string;

  /** Its tip in the bone's or prop's frame, metres. */
  tip: IAutoMovieVector3;

  /** Its tail in the same frame, metres. */
  tail: IAutoMovieVector3;

  /** Its radius, metres; at its tip where `tailRadius` is given. */
  radius: number;

  /** Its radius at its tail, metres; `radius` when absent. */
  tailRadius?: number;

  /** The action second it can first strike. */
  start: number;

  /** The action second it stops striking. */
  end: number;

  /** Its greatest speed over the window, metres per second, never exceeded. */
  speed: number;

  /**
   * The names of the motion's modifiers (`IAutoMovieMotionHumanPreparedPart.modifiers`)
   * that ride it after its stop; each is named by a part of the motion. None
   * when absent.
   */
  rides?: readonly string[];

  /**
   * How much of the strike its preparation shows
   * (`IAutoMovieMotionHumanWeapon.IStrike.telegraph`), which a defence that
   * answers the motion reads; nothing when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  telegraph?: number;

  /**
   * The strike's decisions, when the weapon is a strike, read when asked. One
   * weapon of a motion at most carries one. None when absent.
   *
   * @returns The record.
   */
  record?(): IAutoMovieMotionHumanStrikingRecord.IRecord;
}
