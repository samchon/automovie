import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

const WALLS = [
  { id: "wallFront", edge: { z: "max" } },
  { id: "wallBack", edge: { z: "min" } },
  { id: "wallLeft", edge: { x: "max" } },
  { id: "wallRight", edge: { x: "min" } },
] as const;

/** The floor, four walls and inside a tray and a basket share. */
export function declareTrayWell<
  Dimension extends "width" | "depth" | "height" | "wall" | string,
>(
  color: string,
): {
  parts: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  inside: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<"inside">,
    Dimension
  >;
} {
  const width = { dimension: "width" as Dimension };
  const depth = { dimension: "depth" as Dimension };
  const height = { dimension: "height" as Dimension };
  const wall = { dimension: "wall" as Dimension };
  const twoWalls = { operator: "*" as const, left: 2, right: wall };
  const tall = { operator: "-" as const, left: height, right: wall };
  const inner = { operator: "-" as const, left: depth, right: twoWalls };
  const span = { operator: "-" as const, left: width, right: twoWalls };
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "box", width, height: wall, depth },
        color,
      },
      ...WALLS.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: side.id,
          shape: {
            type: "box",
            width: "z" in side.edge ? width : wall,
            height: tall,
            depth: "z" in side.edge ? wall : inner,
          },
          color,
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...WALLS.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: { part: "floor", align: { ...side.edge, y: "max" } },
          child: { part: side.id, align: { ...side.edge, y: "min" } },
        }),
      ),
    ],
    inside: {
      id: "inside",
      kind: "surface",
      at: { part: "floor", align: { y: "max" } },
      width: span,
      depth: inner,
    },
  };
}
