import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGrip,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A prop held from the film's start: the prop, the hand, the closed digits
 * and the prop's frame in the hand's grip frame.
 */
export interface IHeld {
  prop: string;
  side: AutoMovieHumanSide;
  site: string;
  grip: AutoMovieGripKind;
  axialRoll: boolean;
  fingers: IAutoMovieMotionHumanGrip.ICloseResult["joints"];
  offset: IAutoMovieRigidTransform;
}
