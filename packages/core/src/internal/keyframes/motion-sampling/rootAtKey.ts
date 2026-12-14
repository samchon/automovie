import type {
  IAutoMovieKeyframe,
  IAutoMovieTransform,
} from "@automovie/interface";

/** The root a key holds, borrowed. */
export function rootAtKey(key: IAutoMovieKeyframe): IAutoMovieTransform | null {
  return key.pose.root;
}
