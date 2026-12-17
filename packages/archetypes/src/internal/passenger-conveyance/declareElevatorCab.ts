import type { IAutoMovieModelSite } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { ELEVATOR_WALL } from "./ELEVATOR_WALL";

const GREY = { color: "#9aa1a8" };

/** A lift car without its door leaves, and the places its riders use. */
export function declareElevatorCab(
  d: Readonly<Record<AutoMovieArchetypeElevator.Dimension, number>>,
): { rows: IBoxRow[]; sites: IAutoMovieModelSite<"entrance" | "floor">[] } {
  const returns: number = d.returnDepth - d.depth;
  const outer: number = d.width + 2 * ELEVATOR_WALL;
  return {
    rows: [
      {
        id: "floor",
        size: [outer, ELEVATOR_WALL, d.depth],
        on: { part: null },
        by: { y: "max", z: "max" },
        color: "#5d6166",
      },
      {
        id: "roof",
        size: [outer, ELEVATOR_WALL, d.depth],
        on: { part: null, offset: { y: d.height } },
        by: { y: "min", z: "max" },
        ...GREY,
      },
      {
        id: "back",
        size: [outer, d.height, ELEVATOR_WALL],
        on: { part: null, offset: { z: -d.depth } },
        by: { y: "min", z: "max" },
        ...GREY,
      },
      {
        id: "header",
        size: [d.door, d.height - d.doorHeight, ELEVATOR_WALL],
        on: { part: null, offset: { y: d.doorHeight, z: returns } },
        by: { y: "min", z: "min" },
        ...GREY,
      },
      ...(
        [
          ["left", 1, "min"],
          ["right", -1, "max"],
        ] as const
      ).flatMap(([side, sign, inner]): IBoxRow[] => [
        {
          id: `side-${side}`,
          size: [ELEVATOR_WALL, d.height, d.depth],
          on: { part: null, offset: { x: (sign * d.width) / 2 } },
          by: { x: inner, y: "min", z: "max" },
          ...GREY,
        },
        {
          id: `return-${side}`,
          size: [(d.width - d.door) / 2, d.height, ELEVATOR_WALL],
          on: { part: null, offset: { x: (sign * d.door) / 2, z: returns } },
          by: { x: inner, y: "min", z: "min" },
          ...GREY,
        },
      ]),
    ],
    sites: [
      {
        id: "entrance",
        kind: "aperture",
        at: { part: null },
        width: d.door,
        height: d.doorHeight,
      },
      {
        id: "floor",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: d.width,
        depth: d.depth,
      },
    ],
  };
}
