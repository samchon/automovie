import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";

/** A lift car without its door leaves, and the places its riders use. */
export function declareElevatorCab(
  wall: number,
  colors: Readonly<Record<AutoMovieArchetypeElevator.Colored, string>>,
): {
  rows: IAutoMovieModelDeclaration.IBind<IBoxRow, AutoMovieArchetypeElevator.Dimension>[];
  sites: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"entrance" | "floor">, AutoMovieArchetypeElevator.Dimension>[];
} {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const door = { dimension: "door" } as const;
  const doorHeight = { dimension: "doorHeight" } as const;
  const returns = {
    operator: "-",
    left: { dimension: "returnDepth" },
    right: depth,
  } as const;
  const outer = { operator: "+", left: width, right: 2 * wall } as const;
  const header = { operator: "-", left: height, right: doorHeight } as const;
  const jamb = {
    operator: "/",
    left: { operator: "-", left: width, right: door },
    right: 2,
  } as const;
  const behind = { operator: "*", left: -1, right: depth } as const;
  return {
    rows: [
      {
        id: "floor",
        size: [outer, wall, depth],
        on: { part: null },
        by: { y: "max", z: "max" },
        color: colors.floor,
      },
      {
        id: "roof",
        size: [outer, wall, depth],
        on: { part: null, offset: { y: height } },
        by: { y: "min", z: "max" },
        color: colors.walls,
      },
      {
        id: "back",
        size: [outer, height, wall],
        on: { part: null, offset: { z: behind } },
        by: { y: "min", z: "max" },
        color: colors.walls,
      },
      {
        id: "header",
        size: [door, header, wall],
        on: { part: null, offset: { y: doorHeight, z: returns } },
        by: { y: "min", z: "min" },
        color: colors.walls,
      },
      ...(
        [
          ["left", 1, "min"],
          ["right", -1, "max"],
        ] as const
      ).flatMap((
        [side, sign, inner],
      ): IAutoMovieModelDeclaration.IBind<IBoxRow, AutoMovieArchetypeElevator.Dimension>[] => [
        {
          id: `side-${side}`,
          size: [wall, height, depth],
          on: {
            part: null,
            offset: {
              x: { operator: "*", left: sign * 0.5, right: width },
            },
          },
          by: { x: inner, y: "min", z: "max" },
          color: colors.walls,
        },
        {
          id: `return-${side}`,
          size: [jamb, height, wall],
          on: {
            part: null,
            offset: {
              x: { operator: "*", left: sign * 0.5, right: door },
              z: returns,
            },
          },
          by: { x: inner, y: "min", z: "min" },
          color: colors.walls,
        },
      ]),
    ],
    sites: [
      {
        id: "entrance",
        at: { part: null },
        width: door,
        height: doorHeight,
      },
      {
        id: "floor",
        at: { part: "floor", align: { y: "max" } },
        width: width,
        depth: depth,
      },
    ],
  };
}
