import type { IAutoMoviePartSpace } from "@automovie/interface";

/** Compose a reusable space declaration from its optional layout, placements, openings and child spaces. */
export function composeSpace(
  input: Omit<IAutoMoviePartSpace, "type">,
): IAutoMoviePartSpace {
  return {
    ...input,
    type: "space",
  };
}
