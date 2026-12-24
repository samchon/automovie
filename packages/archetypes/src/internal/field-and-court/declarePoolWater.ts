import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";
import { touching } from "../contact-surfaces/touching";
import { COURT_COLORS } from "./COURT_COLORS";

/** A level translucent rectangle at Y = 0, seen from above. */
export function declarePoolWater(
  draw: IAutoMovieModelDraw<AutoMovieArchetypePoolWater.Dimension>,
  params: AutoMovieArchetypePoolWater.IParams,
): IAutoMovieModelDeclaration<"water", AutoMovieArchetypePoolWater.Dimension> {
  const colors = { ...COURT_COLORS.poolWater, ...params.colors };
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const across = (factor: number) => ({
    operator: "*",
    left: { dimension: "width" },
    right: factor,
  } as const);
  const along = (factor: number) => ({
    operator: "*",
    left: { dimension: "length" },
    right: factor,
  } as const);
  const [left, right] = [across(-0.5), across(0.5)];
  const [near, far] = [along(-0.5), along(0.5)];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "poolWater",
    name: "Pool water",
    draw,
    parts: [
      {
        id: "surface",
        color: colors.water,
        opacity: 0.42,
        roughness: 0.42,
        shape: {
          type: "sheet",
          outline: [
            { x: left, y: near },
            { x: right, y: near },
            { x: right, y: far },
            { x: left, y: far },
          ],
        },
      },
    ],
    connections: [
      { parent: { part: null, turn: { x: -90 } }, child: { part: "surface" } },
    ],
    sites: touching([
      {
        id: "water",
        at: { part: null },
        width,
        depth: length,
      },
    ]),
    physics: null,
  };
}
