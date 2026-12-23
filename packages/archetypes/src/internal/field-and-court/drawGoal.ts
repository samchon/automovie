import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { GOAL_BANDS } from "../sport-implements/GOAL_BANDS";
import { GOAL_BUILD_NETS } from "./GOAL_BUILD_NETS";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";

/**
 * The dimensions of a goal, a hoop or a net. Every kind is offered, so a
 * dimension only another kind has is refused; a volleyball net also takes its
 * competition's figures.
 */
export function drawGoal(
  kind: AutoMovieArchetypeGoal.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>
  >,
  seed: number | undefined,
  net?: AutoMovieArchetypeGoal.IKindNets["volleyballNet"],
): IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension> {
  // What a kind asks of its author beside its rule's bands.
  const own: Partial<
    Record<
      AutoMovieArchetypeGoal.Kind,
      Omit<IAutoMovieModelOption<AutoMovieArchetypeGoal.Dimension>, "bands">
    >
  > = {
    volleyballNet: {
      choices: {
        net: {
          value: net,
          options: {
            men: { figures: GOAL_BUILD_NETS.volleyballNet?.men },
            women: { figures: GOAL_BUILD_NETS.volleyballNet?.women },
          },
        },
      },
    },
    iceHockeyGoal: {
      limits: {
        bar: { unit: "m", required: true, minimum: 0, open: "minimum", maximum: null, source: "Measure the goal pipe diameter." },
      },
    },
  };
  return {
    family: "goal",
    units: GOAL_BUILD_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          Object.entries(GOAL_BANDS).map(
            ([name, bands]): [
              string,
              IAutoMovieModelOption<AutoMovieArchetypeGoal.Dimension>,
            ] => [
              name,
              { bands, ...own[name as AutoMovieArchetypeGoal.Kind] },
            ],
          ),
        ),
      },
    },
  };
}
