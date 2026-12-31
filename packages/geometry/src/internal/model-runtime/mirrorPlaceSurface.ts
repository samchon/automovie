import type { IAutoMovieModelPlaceSurface } from "@automovie/interface";

import { mirrorLaidFrame } from "./mirrorLaidFrame";

/** Reflect the surface of a contact, whose `across` turns back. An outline keeps its winding. */
export function mirrorPlaceSurface(
  surface: IAutoMovieModelPlaceSurface,
  across: "x" | "z",
): IAutoMovieModelPlaceSurface {
  const flip = <P extends { readonly x: number; readonly z: number }>(p: P): P => ({
    ...p,
    [across]: 0 - p[across],
  });
  const frame: Pick<IAutoMovieModelPlaceSurface, "frame"> = surface.frame
    ? { frame: mirrorLaidFrame(surface.frame, across) }
    : {};
  switch (surface.type) {
    case "patch":
      return { ...surface, ...frame, outline: surface.outline.map(flip).reverse() };
    case "line":
      return { ...surface, ...frame, points: surface.points.map(flip) };
    case "point":
      return { ...surface, ...frame };
  }
}
