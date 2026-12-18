import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { TRAY_WALL } from "./TRAY_WALL";

const WALLS = [
  { id: "wallFront", edge: { z: "max" } },
  { id: "wallBack", edge: { z: "min" } },
  { id: "wallLeft", edge: { x: "max" } },
  { id: "wallRight", edge: { x: "min" } },
] as const;

/** The floor, four walls and inside a tray and a basket share. */
export function declareTrayWell(
  width: number,
  depth: number,
  height: number,
  color: string,
): {
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
  inside: IAutoMovieModelSite<"inside">;
} {
  const less = (size: number, walls: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { size: 1 } },
          { factor: -walls * TRAY_WALL },
        ],
      },
      { size },
    );
  const tall: number = less(height, 1);
  const inner: number = less(depth, 2);
  const span: number = less(width, 2);
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "box", width, height: TRAY_WALL, depth },
        color,
      },
      ...WALLS.map(
        (wall): IAutoMovieModelElement => ({
          id: wall.id,
          shape: {
            type: "box",
            width: "z" in wall.edge ? width : TRAY_WALL,
            height: tall,
            depth: "z" in wall.edge ? TRAY_WALL : inner,
          },
          color,
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...WALLS.map(
        (wall): IAutoMovieModelConnection => ({
          parent: { part: "floor", align: { ...wall.edge, y: "max" } },
          child: { part: wall.id, align: { ...wall.edge, y: "min" } },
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
