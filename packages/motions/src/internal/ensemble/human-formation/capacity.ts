import type { IAutoMovieFormationLayout } from "@automovie/interface";

/**
 * How many members a layout places: its ranks times files, the square of a
 * wedge's depth, and any number for an arc or a scatter.
 *
 * @param layout The layout.
 * @returns The capacity.
 */
export function capacity(layout: IAutoMovieFormationLayout): number {
  if (layout.kind === "line" || layout.kind === "column")
    return layout.ranks * layout.files;
  if (layout.kind === "wedge") return layout.depth * layout.depth;
  return Infinity;
}
