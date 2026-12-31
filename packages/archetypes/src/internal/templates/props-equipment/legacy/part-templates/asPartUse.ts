import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";

/**
 * Normalize a direct part declaration or an existing part use into a part use.
 */
export function asPartUse(
  input: IAutoMoviePart | IAutoMoviePartUse,
): IAutoMoviePartUse {
  return "part" in input ? input : AutoMovieArchetypePart.use(input);
}
