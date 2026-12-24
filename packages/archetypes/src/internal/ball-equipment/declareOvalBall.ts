import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { declareBallSites } from "./declareBallSites";

type Dimension = AutoMovieArchetypeOvalBall.Dimension | "rebound";

/**
 * An inflated ball swelling from two ends to its middle, resting on the floor
 * along X.
 */
export function declareOvalBall(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeOvalBall.IParams,
  kind: AutoMovieArchetypeOvalBall.Kind,
): IAutoMovieModelDeclaration<AutoMovieArchetypeOvalBall.Affordance, Dimension> {
  const diameter = { dimension: "diameter" } as const;
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ball",
    name: `${kind} ball`,
    draw,
    parts: [
      {
        id: "ball",
        color: params.color ?? BALL_BUILD_COLORS[kind],
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled(0.5, quantity<Dimension>("length")),
            y: radius,
            z: radius,
          },
          latitudes: 16,
          longitudes: 32,
        },
        hollow: quantity<Dimension>("wall"),
      },
    ],
    stands: true,
    sites: touching(declareBallSites(params.grip, diameter)),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "soft" },
  };
}
