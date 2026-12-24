import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { GOAL_BANDS } from "../sport-implements/GOAL_BANDS";
import { GOAL_BUILD_NETS } from "./GOAL_BUILD_NETS";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";

/**
 * The dimensions of a goal, a hoop or a net. Every kind is offered, so a
 * dimension only another kind has is reported; a volleyball net also takes its
 * competition's figures. The sizes are the rules' or, for a specimen, the
 * author's own.
 *
 * @param lean How far a goal's rear net leans from the ground to the crossbar,
 *   metres; absent where no net leans.
 */
export function drawGoal(
  kind: AutoMovieArchetypeGoal.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>
  >,
  seed: number | undefined,
  sizes?: "published" | "specimen",
  net?: AutoMovieArchetypeGoal.IKindNets["volleyballNet"],
  lean?: number,
): IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension> {
  // What a kind asks of its author beside its rule's bands.
  const own: Partial<
    Record<
      AutoMovieArchetypeGoal.Kind,
      Pick<IAutoMovieModelOption<AutoMovieArchetypeGoal.Dimension>, "limits">
    >
  > = {
    iceHockeyGoal: {
      limits: {
        bar: {
          unit: "m",
          required: true,
          minimum: 0,
          open: "minimum",
          maximum: null,
          source: "Measure the goal pipe diameter.",
        },
      },
    },
  };
  const classes = {
    choices: {
      net: {
        value: net,
        options: {
          men: { figures: GOAL_BUILD_NETS.volleyballNet?.men },
          women: { figures: GOAL_BUILD_NETS.volleyballNet?.women },
        },
      },
    },
    fixes: ["height"] as const,
  };
  return {
    family: "goal",
    units: GOAL_BUILD_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
      ...(lean === undefined
        ? {}
        : { lean: { unit: "m", minimum: 0, maximum: null, source: "The rear net comes no farther forward at the ground than at the crossbar." } }),
    },
    laws: lean === undefined ? undefined : { slope: { type: "distance", offsets: ["height", "lean"] } },
    fixed: { ...params, ...(lean === undefined ? {} : { lean }) },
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
              {
                ...own[name as AutoMovieArchetypeGoal.Kind],
                choices: {
                  sizes: specimenChoice<AutoMovieArchetypeGoal.Dimension>(
                    sizes,
                    bands,
                    GOAL_BUILD_UNITS,
                    undefined,
                    name === "volleyballNet" ? classes : undefined,
                  ),
                },
              },
            ],
          ),
        ),
      },
    },
  };
}
