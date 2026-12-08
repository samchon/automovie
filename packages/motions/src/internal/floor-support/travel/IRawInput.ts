import type {
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The parameters as authored or saved, the destination's tag optional.
 */
export interface IRawInput extends Pick<
  IAutoMovieMotionHumanLogRoll,
  "toward" | "end" | "manner"
> {
  type?: string;
  halfTurns?: number;
  to?: IAutoMovieVector3;
}
