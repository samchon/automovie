import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { TABLE_TENNIS_TABLE_HEIGHT } from "./TABLE_TENNIS_TABLE_HEIGHT";
import { TABLE_TENNIS_TABLE_LENGTH } from "./TABLE_TENNIS_TABLE_LENGTH";
import { TABLE_TENNIS_TABLE_NET } from "./TABLE_TENNIS_TABLE_NET";
import { TABLE_TENNIS_TABLE_WIDTH } from "./TABLE_TENNIS_TABLE_WIDTH";

/** A top on four legs, its net across the middle. */
export function declareTableTennisTable(
  params: Pick<AutoMovieArchetypeTableTennisTable.IParams, "id" | "location">,
  draw: IAutoMovieModelDraw<"mass">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableTennisTable.Affordance,
  "mass"
> {
  const top: number = 0.025;
  const leg: number = 0.05;
  const legs = [
    { name: "leg-left-near", x: "min", z: "min", sideways: 1, endways: 1 },
    { name: "leg-left-far", x: "min", z: "max", sideways: 1, endways: -1 },
    { name: "leg-right-near", x: "max", z: "min", sideways: -1, endways: 1 },
    { name: "leg-right-far", x: "max", z: "max", sideways: -1, endways: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tableTennisTable",
    name: "table tennis table",
    draw,
    parts: [
      {
        id: "top",
        color: "#1d4f8f",
        shape: {
          type: "box",
          width: TABLE_TENNIS_TABLE_WIDTH,
          height: top,
          depth: TABLE_TENNIS_TABLE_LENGTH,
        },
      },
      {
        id: "net",
        color: "#f2f2f2",
        shape: {
          type: "box",
          width: TABLE_TENNIS_TABLE_WIDTH + 2 * TABLE_TENNIS_TABLE_NET,
          height: TABLE_TENNIS_TABLE_NET,
          depth: 0.004,
        },
      },
      ...legs.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: "#2b2b2b",
          shape: {
            type: "box",
            width: leg,
            height: TABLE_TENNIS_TABLE_HEIGHT - top,
            depth: leg,
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: TABLE_TENNIS_TABLE_HEIGHT } },
        child: { part: "top", align: { y: "max" } },
      },
      {
        parent: { part: "top", align: { y: "max" } },
        child: { part: "net", align: { y: "min" } },
      },
      ...legs.map(
        ({ name, x, z, sideways, endways }): IAutoMovieModelConnection => ({
          parent: {
            part: "top",
            align: { x, y: "min", z },
            offset: { x: sideways * 2 * leg, z: endways * 2 * leg },
          },
          child: { part: name, align: { y: "max" } },
        }),
      ),
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "top", align: { y: "max" } },
        width: TABLE_TENNIS_TABLE_WIDTH,
        depth: TABLE_TENNIS_TABLE_LENGTH,
      },
      { id: "net", kind: "socket", at: { part: "net", align: { y: "max" } } },
      {
        id: "end",
        kind: "socket",
        at: { part: "top", align: { y: "max", z: "min" } },
      },
      {
        id: "far",
        kind: "socket",
        at: { part: "top", align: { y: "max", z: "max" } },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
