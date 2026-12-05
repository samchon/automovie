import type { IAutoMovieHumanSurfaceBoundary, IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

/** Resolved boundary of a chain end; ends without an event are poles. */
export function humanBodySurfacePolesBoundary(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  end: "bottom" | "top",
): IAutoMovieHumanSurfaceBoundary {
  const resolved: IAutoMovieHumanSurfaceBoundary | undefined =
    context.boundaries.get(target.name + ":" + end);
  if (resolved !== undefined) return resolved;
  for (const roots of context.roots.values())
    if (
      roots.some(
        (r): boolean =>
          r.appendage?.chain === target.name && r.appendage.end === end,
      )
    )
      return { kind: "root" };
  return { kind: "pole" };
}
