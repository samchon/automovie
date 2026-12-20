import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { PUTTING_GREEN_CUP_DEPTH } from "./PUTTING_GREEN_CUP_DEPTH";
import { PUTTING_GREEN_CUP_DIAMETER } from "./PUTTING_GREEN_CUP_DIAMETER";
import { PUTTING_GREEN_SECTORS } from "./PUTTING_GREEN_SECTORS";

/** A square slab of turf, its top at Y = 0, with a cup sunk in its middle. */
export function declarePuttingGreen(
  draw: IAutoMovieModelDraw<"side">,
  params: AutoMovieArchetypePuttingGreen.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePuttingGreen.Affordance, "side"> {
  const side = { dimension: "side" } as const;
  const base: number = 0.02;
  // The slab's edges, half its drawn side to either way.
  const edge = (toward: number) => ({ operator: "*", left: side, right: toward * 0.5 } as const);
  const low = edge(-1);
  const high = edge(1);
  const cup: number = PUTTING_GREEN_CUP_DIAMETER / 2;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "puttingGreen",
    name: "putting green",
    draw,
    parts: [
      {
        id: "turf",
        color: "#3f8a3a",
        shape: {
          type: "extrusion",
          outer: [
            { x: low, y: low },
            { x: high, y: low },
            { x: high, y: high },
            { x: low, y: high },
          ],
          holes: [
            [
              {
                center: { x: 0, y: 0 },
                radii: { x: cup, y: cup },
                from: 0,
                to: 360,
                segments: PUTTING_GREEN_SECTORS,
              },
            ],
          ],
          depth: PUTTING_GREEN_CUP_DEPTH + base,
        },
      },
      {
        id: "cupBottom",
        color: "#e9e9e4",
        shape: {
          type: "box",
          width: PUTTING_GREEN_CUP_DIAMETER,
          height: base,
          depth: PUTTING_GREEN_CUP_DIAMETER,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, turn: { x: -90 } },
        child: { part: "turf", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: -PUTTING_GREEN_CUP_DEPTH } },
        child: { part: "cupBottom", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "green",
        kind: "surface",
        at: { part: null },
        width: side,
        depth: side,
      },
      { id: "cup", kind: "socket", at: { part: null } },
    ],
    physics: { mass: params.mass, material: "fabric" },
  };
}
