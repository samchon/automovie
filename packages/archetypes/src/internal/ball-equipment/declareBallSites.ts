import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/** The hand closes across the height at the ball's centre. */
export function declareBallSites<Dimension extends "diameter" | "length">(
  grip: "power" | "two-hand",
  high: IAutoMovieModelDeclaration.IQuantity<Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"grip" | "top">, Dimension>[] {
  const facing = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } };
  return [
    {
      id: "grip",
      kind: "handle",
      symmetry: "round",
      at: { part: "ball", axes: "model", facing },
      grip,
      aperture: high,
    },
    {
      // The ball's highest point over its middle; on a long ball's own axes
      // `y` would run along the ball to its end.
      id: "top",
      kind: "surface",
      at: {
        part: null,
        align: { x: "center", y: "max", z: "center" },
        facing,
      },
    },
  ];
}
