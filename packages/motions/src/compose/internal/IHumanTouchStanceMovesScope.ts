import type {
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTouchStance,
} from "@automovie/interface";
import type { HumanTouchStanceMovesShoulder } from "./HumanTouchStanceMovesShoulder";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IAutoMoviePoseResolution } from "@automovie/interface";
import type { IAutoMovieMotionHumanReach } from "@automovie/interface";

/*
 * What a touch stance builds its posture moves from.
 */
export interface IHumanTouchStanceMovesScope {
  /*
   * The stance's props.
   */
  props: IAutoMovieMotionHumanTouchStance.IProps;

  /*
   * The body.
   */
  body: IAutoMovieMotionHumanTouchStance.IProps["body"];

  /*
   * The feet the heels rise on; none when absent.
   */
  feet: IAutoMovieMotionHumanRise.Stance | undefined;

  /*
   * The working arm's shoulder girdle.
   */
  shoulder: HumanTouchStanceMovesShoulder;

  /*
   * The working arm's reach check.
   */
  checkReach: (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  resolution?: IAutoMoviePoseResolution.ISource,
) => IAutoMovieMotionHumanReach.ICheck;
}
