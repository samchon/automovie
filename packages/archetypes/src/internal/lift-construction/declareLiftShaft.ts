import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { ELEVATOR_WALL } from "../passenger-conveyance/ELEVATOR_WALL";
import { declareBoxes } from "../vehicle-structures/declareBoxes";

const GREY = { color: "#9aa1a8" };

/** A shaft's four walls, the front one cut by a doorway at every stop. */
export function declareLiftShaft(shaft: {
  width: number;
  bottom: number;
  top: number;
  front: number;
  back: number;
  doorways: readonly (readonly IAutoMoviePlanarPoint[])[];
}): Pick<IAutoMovieModelDeclaration, "parts" | "connections"> {
  const { width, bottom, top, front, back } = shaft;
  const height: number = top - bottom;
  const walls = declareBoxes([
    {
      id: "back",
      size: [width, height, ELEVATOR_WALL],
      on: { part: null, offset: { y: bottom, z: back } },
      by: { y: "min", z: "min" },
      ...GREY,
    },
    ...([-1, 1] as const).map((side) => ({
      id: `side-${side}`,
      size: [ELEVATOR_WALL, height, front - back - 2 * ELEVATOR_WALL] as const,
      on: {
        part: "back",
        align: { x: side < 0 ? "min" : "max", y: "min", z: "max" },
      } as const,
      by: { x: side < 0 ? "min" : "max", y: "min", z: "min" } as const,
      ...GREY,
    })),
  ]);
  return {
    parts: [
      {
        id: "front",
        shape: {
          type: "extrusion",
          outer: [
            { x: -width / 2, y: bottom },
            { x: width / 2, y: bottom },
            { x: width / 2, y: top },
            { x: -width / 2, y: top },
          ],
          holes: shaft.doorways,
          depth: ELEVATOR_WALL,
        },
        ...GREY,
      },
      ...walls.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { z: front } },
        child: { part: "front", align: { z: "max" } },
      },
      ...walls.connections,
    ],
  };
}
