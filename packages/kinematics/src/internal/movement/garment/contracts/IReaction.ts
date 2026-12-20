import type { IAutoMovieVector3 } from "@automovie/interface";

/** The impulse that holds one engaged pair. */
export interface IReaction {
  readonly id: string;
  /** Impulse in N s on the left particle. The right receives its negative. */
  readonly impulse: IAutoMovieVector3;
}
