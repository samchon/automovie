import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { COURT_COLORS } from "./COURT_COLORS";
import { PUTTING_GREEN_HOLE } from "./PUTTING_GREEN_HOLE";

/** A square slab of turf, its top at Y = 0, with a cup sunk in its middle. */
export function declarePuttingGreen(
  draw: IAutoMovieModelDraw<"side">,
  params: AutoMovieArchetypePuttingGreen.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePuttingGreen.Affordance, "side"> {
  const colors = { ...COURT_COLORS.puttingGreen, ...params.colors };
  const side = { dimension: "side" } as const;
  const { diameter, depth: sunk, floor: base } = {
    ...PUTTING_GREEN_HOLE,
    ...params.hole,
  };
  // The slab's edges, half its drawn side to either way.
  const edge = (toward: number) => ({
    operator: "*",
    left: side,
    right: { operator: "*" as const, left: toward, right: 0.5 },
  } as const);
  const low = edge(-1);
  const high = edge(1);
  const cup = scaled<"side">(0.5, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "puttingGreen",
    name: "putting green",
    draw,
    parts: [
      {
        id: "turf",
        color: colors.turf,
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
              },
            ],
          ],
          depth: sum<"side">(sunk, base),
        },
      },
      {
        id: "cupBottom",
        color: colors.cup,
        shape: {
          type: "cylinder",
          radius: cup,
          height: base,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, turn: { x: -90 } },
        child: { part: "turf", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: scaled<"side">(-1, sunk) } },
        child: { part: "cupBottom", align: { y: "max" } },
      },
    ],
    sites: touching([
      {
        id: "green",
        at: { part: null },
        width: side,
        depth: side,
      },
      { id: "cup", at: { part: null } },
    ]),
    physics: { mass: params.mass, material: "fabric" },
  };
}
