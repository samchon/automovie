import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { ELEVATOR_WALL } from "./ELEVATOR_WALL";

const GREY = { color: "#9aa1a8" };

/** A lift car without its door leaves, and the places its riders use. */
export function declareElevatorCab(
  d: Readonly<Record<AutoMovieArchetypeElevator.Dimension, number>>,
): { rows: IBoxRow[]; sites: IAutoMovieModelSite<"entrance" | "floor">[] } {
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      {
        width: d.width,
        depth: d.depth,
        returnDepth: d.returnDepth,
        door: d.door,
        height: d.height,
        doorHeight: d.doorHeight,
      },
    );
  const returns: number = law([
    { factor: 1, powers: { returnDepth: 1 } },
    { factor: -1, powers: { depth: 1 } },
  ]);
  const outer: number = law([
    { factor: 1, powers: { width: 1 } },
    { factor: 2 * ELEVATOR_WALL },
  ]);
  const header: number = law([
    { factor: 1, powers: { height: 1 } },
    { factor: -1, powers: { doorHeight: 1 } },
  ]);
  const jamb: number = law([
    { factor: 0.5, powers: { width: 1 } },
    { factor: -0.5, powers: { door: 1 } },
  ]);
  const behind: number = law([{ factor: -1, powers: { depth: 1 } }]);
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
        on: { part: null, offset: { z: behind } },
        by: { y: "min", z: "max" },
        ...GREY,
      },
      {
        id: "header",
        size: [d.door, header, ELEVATOR_WALL],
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
          on: {
            part: null,
            offset: {
              x: law([{ factor: sign * 0.5, powers: { width: 1 } }]),
            },
          },
          by: { x: inner, y: "min", z: "max" },
          ...GREY,
        },
        {
          id: `return-${side}`,
          size: [jamb, d.height, ELEVATOR_WALL],
          on: {
            part: null,
            offset: {
              x: law([{ factor: sign * 0.5, powers: { door: 1 } }]),
              z: returns,
            },
          },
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
