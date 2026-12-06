import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
  IAutoMovieMotionHumanThrowObjectLever,
} from "@automovie/interface";
import type {
  prepareStance as precisionThrowPrepareStance,
} from "../../trunk-pose/precision-throw/prepareStance";
import type {
  ILever as IThrowObjectLeverLever,
} from "../../throwObject/throw-object-lever/ILever";

/**
 * The throw's world-space places, stance and solved release.
 */
export interface IThrowObjectAim {
  /**
   * The entry probe frame from which the throw's places are measured.
   */
  frame: IAutoMovieMotionHumanFrame;

  /**
   * The chamber grip point, in world metres.
   */
  chamber: IAutoMovieVector3;

  /**
   * The follow-through grip point, in world metres.
   */
  finish: IAutoMovieVector3;

  /**
   * The resolved target, in world metres.
   */
  target: IAutoMovieVector3;

  /**
   * The unit direction toward the target across the floor.
   */
  toward: IAutoMovieVector3;

  /**
   * World up, used to orient the grip.
   */
  up: IAutoMovieVector3;

  /**
   * The optional style-specific stance, also used by the trunk primitive.
   */
  stance: ReturnType<typeof precisionThrowPrepareStance>;

  /**
   * The grip point at release, in world metres.
   */
  release: IAutoMovieVector3;

  /**
   * The optional authored implement used to transfer the grip's motion to the
   * projectile.
   */
  implement: IAutoMovieMotionHumanThrowObjectLever.IImplement | undefined;

  /**
   * The released point, its velocity and the grip's share of the launch.
   */
  lever: IThrowObjectLeverLever;

  /**
   * The hand velocity carried through release, in world metres per second.
   */
  velocity: IAutoMovieVector3;

  /**
   * The acceleration phase duration, in seconds, including the carry to
   * release.
   */
  accelerate: number;

  /**
   * The grip point immediately before the release carry, in world metres.
   */
  before: IAutoMovieVector3;

  /**
   * The grip point immediately after the release carry, in world metres.
   */
  after: IAutoMovieVector3;
}
