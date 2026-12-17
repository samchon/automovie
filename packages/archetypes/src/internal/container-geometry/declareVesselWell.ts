import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { VESSEL_WALL } from "./VESSEL_WALL";

/**
 * The side of the largest square inside a round floor of unit diameter whose
 * collider has twelve sides.
 */
const FLOOR_SQUARE: number = Math.cos(Math.PI / 12) * Math.SQRT1_2;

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
  const inside: number = Math.min(
    diameter - 2 * VESSEL_WALL,
    diameter * FLOOR_SQUARE,
  );
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius: diameter / 2, height: VESSEL_WALL },
        color,
      },
      ...WALLS.map(
        (wall): IAutoMovieModelElement => ({
          id: wall.id,
          shape: {
            type: "box",
            width: "z" in wall.edge ? diameter : VESSEL_WALL,
            height: height - VESSEL_WALL,
            depth: "z" in wall.edge ? VESSEL_WALL : diameter - 2 * VESSEL_WALL,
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
        width: inside,
        depth: inside,
      },
    ],
  };
}
