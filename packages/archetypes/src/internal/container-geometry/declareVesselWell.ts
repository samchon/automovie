import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { VESSEL_WALL } from "./VESSEL_WALL";

const WALLS = [
  { id: "wallFront", edge: { z: "max" } },
  { id: "wallBack", edge: { z: "min" } },
  { id: "wallLeft", edge: { x: "max" } },
  { id: "wallRight", edge: { x: "min" } },
] as const;

/** An open vessel's round floor, four walls, rim and supported inside. */
interface IVesselWell {
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
  sites: readonly IAutoMovieModelSite<"rim" | "inside">[];
}

/** The floor, walls, rim and inside every vessel shares. */
export function declareVesselWell(
  diameter: number,
  height: number,
  color: string,
): IVesselWell {
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter },
  );
  const tall: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: -VESSEL_WALL }] },
    { height },
  );
  const inner: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { diameter: 1 } },
        { factor: -2 * VESSEL_WALL },
      ],
    },
    { diameter },
  );
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius, height: VESSEL_WALL },
        color,
      },
      ...WALLS.map(
        (wall): IAutoMovieModelElement => ({
          id: wall.id,
          shape: {
            type: "box",
            width: "z" in wall.edge ? diameter : VESSEL_WALL,
            height: tall,
            depth: "z" in wall.edge ? VESSEL_WALL : inner,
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
    sites: [
      {
        id: "rim",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width: diameter,
        depth: diameter,
      },
      {
        id: "inside",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        materialPart: "floor",
        cover: { clear: WALLS.map((wall) => wall.id) },
      },
    ],
  };
}
