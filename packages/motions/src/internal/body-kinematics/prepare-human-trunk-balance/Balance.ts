import type {
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
} from "@automovie/interface";

/**
 * A stance can borrow the caller's synchronous FK and ROM metadata.
 */
export type Balance = (
  posture: IAutoMovieMotionHumanPosture,
  weight: number,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  sides?: readonly AutoMovieHumanSide[],
  ratio?: number,
) => IAutoMovieMotionHumanPosture;
