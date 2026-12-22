import type { IAutoMovieVector3 } from "@automovie/interface";

/** How one free variable moves a held frame in the world, per unit. */
export interface IBodyScrew {
  /** The freedom, and which of its motions this is. */
  readonly id: string;
  readonly motion: number;
  /** Radians of turn, and metres that the frame's origin travels. */
  readonly turn: IAutoMovieVector3;
  readonly travel: IAutoMovieVector3;
}
