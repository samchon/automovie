import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePuck } from "../../models/sport/ball/AutoMovieArchetypePuck";
import { touching } from "../contact-surfaces/touching";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { declareBallSites } from "./declareBallSites";

/** A rubber disc lying flat on the ice. */
export function declarePuck(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePuck.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePuck.Affordance, Dimension> {
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ball",
    name: "puck",
    draw,
    parts: [
      {
        id: "ball",
        color: params.color ?? BALL_BUILD_COLORS.puck,
        surface: "rubber",
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: touching([
      ...declareBallSites("power", length),
      {
        id: "edge",
        kind: "surface",
        direction: "normal",
        at: {
          part: "ball",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: diameter,
        depth: length,
      },
    ]),
    physics: {
      mass,
      material: "rubber",
    },
  };
}

/** The puck's sizes, and those that only the balls of its draw have. */
type Dimension =
  | AutoMovieArchetypePuck.Dimension
  | "circumference"
  | "wall"
  | "rebound";
