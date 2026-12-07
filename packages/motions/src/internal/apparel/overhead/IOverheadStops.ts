
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The admitted prop poses and the length of each intervening span. */
export interface IOverheadStops {
  frames: readonly IAutoMovieRigidTransform[];
  lengths: readonly number[];
  released: boolean;
}
