import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { declareBallSites } from "./declareBallSites";

/** A round-ended ball resting on the floor, its long axis along X. */
export function declareOvalBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeOvalBall.Dimension>,
  params: AutoMovieArchetypeOvalBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const kind: AutoMovieArchetypeOvalBall.Kind = (params.kind ?? "rugby");
  const radius = ({ operator: "*", left: { dimension: "diameter" }, right: 1 / 2 } as const);
  // The round ends' centres stand one radius inside the drawn length's ends.
  const end = (side: number) => ({ operator: "+", left: { operator: "*", left: { dimension: "length" }, right: side * 0.5 }, right: { operator: "*", left: { dimension: "diameter" }, right: side * -0.5 } } as const);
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
          type: "strut",
          radius,
          from: { part: null, offset: { x: end(-1) } },
          to: { part: null, offset: { x: end(1) } },
          round: true,
        },
      },
    ],
    stands: true,
    sites: declareBallSites(params.grip, diameter),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
