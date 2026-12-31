import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/** Matter of a drawn-only leaf that adds neither mass nor collider. */
export function declareMatterDrawn(input: AutoMovieArchetypeMatter.IDrawnInput = {}): AutoMovieArchetypeMatter.Matter {
  return {
    ...input,
    weight: { type: "drawing" as const },
  };
}
