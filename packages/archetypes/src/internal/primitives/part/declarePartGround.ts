import type { IAutoMoviePartGround } from "@automovie/interface";

/** State one below-floor support and horizontal origin law. */
export function declarePartGround(input: IAutoMoviePartGround = {}): IAutoMoviePartGround {
  return { ...input };
}
