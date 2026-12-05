import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { humanBodyRootsPrepareInside } from "../../root-attachment/body-roots/humanBodyRootsPrepareInside";
import { humanBodyRootsPrepareStation } from "../../root-attachment/body-roots/humanBodyRootsPrepareStation";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

/**
 * The test that sorts a chain's cells: the key of the hole a cell with a
 * corner inside one of the chain's root loops belongs to (the chain's name,
 * or the span key of an opening spanning two chains), null for skin; null
 * itself when the chain has no loops.
 */
export function humanBodySurfacePolesHoling(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
): ((corners: readonly [number, number][]) => string | null) | null {
  const roots = context.roots.get(target.name);
  if (roots === undefined) return null;

  // A loop winding round the cap pole leaves out the chart beyond it.
  const toward: number = target.pole?.end === "bottom" ? -1 : 1;
  const paths = roots.map((root) => {
    if (root.appendage?.winding === undefined)
      return { root, inside: humanBodyRootsPrepareInside(root.loop) };
    const station = humanBodyRootsPrepareStation(root.loop);
    return {
      root,
      inside: (s: number, t: number): boolean => toward * (s - station(t)) > 0,
    };
  });
  return (corners: readonly [number, number][]): string | null => {
    for (const { root, inside } of paths)
      if (
        corners.some(([s, t]: [number, number]): boolean =>
          inside(s, t),
        )
      )
        return root.span ?? target.name;
    return null;
  };
}
