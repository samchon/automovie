import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { declareBallSites } from "./declareBallSites";

/** A ball swelling from two ends to its middle, resting on the floor along X. */
export function declareOvalBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeOvalBall.Dimension>,
  params: AutoMovieArchetypeOvalBall.IParams,
  kind: AutoMovieArchetypeOvalBall.Kind,
):IAutoMovieModelDeclaration<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: { dimension: "diameter" }, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ball",
    name: `${kind} ball`,
    draw,
    parts: [
      {
        id: "ball",
        color: BALL_BUILD_COLORS[kind],
        shape: {
          type: "ellipsoid",
          radii: {
            x: { operator: "*", left: { dimension: "length" }, right: 1 / 2 },
            y: radius,
            z: radius,
          },
          latitudes: 16,
          longitudes: 32,
        },
        // @todo Only a sphere takes `hollow`. A shell's inertia for any closed
        // shape, from a stated wall, replaces the solid's here.
      },
    ],
    stands: true,
    sites: declareBallSites(params.grip, diameter),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
