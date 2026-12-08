import type {
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A displayed wrist can read its action second. A linear wrist additionally
 * declares a posture-independent world translation and its borrowed inputs.
 */
export interface ILeanIntoProps extends IAutoMovieMotionHumanLeanInto.IProps {
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    t?: number,
  ) => IAutoMovieVector3;
  linearWrist?: {
    readonly origin: IAutoMovieVector3;
    readonly travel: number | undefined;
  };
}
