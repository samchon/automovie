import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeOvalBall.Dimension, number>
  >;
  const { diameter, mass } = values;
  const kind: AutoMovieArchetypeOvalBall.Kind = dimensions.choices.kind;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    values,
  );
  // The round ends' centres stand one radius inside the drawn length's ends.
  const end = (side: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: side * 0.5, powers: { length: 1 } },
          { factor: side * -0.5, powers: { diameter: 1 } },
        ],
      },
      values,
    );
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
          from: { part: null, offset: { x: end(-1) } },
          to: { part: null, offset: { x: end(1) } },
          round: true,
        },
      },
    ],
    stands: true,
    sites: declareBallSites(diameter, diameter),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
