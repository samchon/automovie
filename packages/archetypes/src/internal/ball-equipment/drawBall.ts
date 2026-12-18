import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { BALL_BUILD_BANDS } from "./BALL_BUILD_BANDS";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";

/**
 * The dimensions of a ball or a puck. Every kind is offered, so a dimension only
 * another kind has is refused.
 */
export function drawBall<Kind extends AutoMovieArchetypeBall.Kind>(
  kind: Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeBall.Dimension, number>>
  >,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBall.Dimension, { kind: Kind }> {
  return {
    family: "ball",
    units: BALL_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          Object.entries(BALL_BUILD_BANDS).map(
            ([name, bands]): [
              string,
              IAutoMovieModelOption<AutoMovieArchetypeBall.Dimension>,
            ] => [name, { bands }],
          ),
        ) as Readonly<
          Record<
            Kind,
            IAutoMovieModelOption<AutoMovieArchetypeBall.Dimension>
          >
        >,
      },
    },
  };
}
