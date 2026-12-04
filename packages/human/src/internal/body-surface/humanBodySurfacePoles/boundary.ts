import type { IAutoMovieHumanSurfaceBoundary, IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

export function boundary(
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
