import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeOvalBall } from "../../sport/equipment/AutoMovieArchetypeOvalBall";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { declareBallSites } from "./declareBallSites";

/** A round-ended ball resting on the floor, its long axis along X. */
export function declareOvalBall(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeOvalBall.Dimension,
    { kind: AutoMovieArchetypeOvalBall.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const { diameter, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeOvalBall.Dimension, number>
  >;
  const kind: AutoMovieArchetypeOvalBall.Kind = dimensions.choices.kind;
  const radius: number = diameter / 2;
  const half: number = length / 2 - radius;
  return {
    id,
    name: `${kind} ball`,
    dimensions,
    parts: [
      {
        id: "ball",
        color: BALL_BUILD_COLORS[kind],
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: -half, y: radius } },
          to: { part: null, offset: { x: half, y: radius } },
          round: true,
        },
      },
    ],
    sites: declareBallSites(diameter, diameter),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
