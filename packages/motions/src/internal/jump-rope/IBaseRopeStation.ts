import type { AutoMovieHumanSide } from "@automovie/interface";

/** A new height for one hand while the other keeps its last station. */
export interface IBaseRopeStation {
  /** The hand that moves. */
  side: AutoMovieHumanSide;

  /** Its new station's height, world metres. */
  height: number;
}
