import type { IAutoMoviePartSpace } from "@automovie/interface";

/**
 * Pure declaration constructors for reusable nested spaces, part placements
 * and wall opening installations.
 *
 * Every function returns plain immutable data without evaluating geometry,
 * placements, passages or clearances.
 */
export namespace AutoMovieArchetypeSpace {
  /** Compose a reusable space from an optional environment layout, placed uses, openings and child spaces. */
  export function compose(
    input: Omit<IAutoMoviePartSpace, "type">,
  ): IAutoMoviePartSpace {
    return {
      ...input,
      type: "space",
    };
  }
}
