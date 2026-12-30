import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIELD_GOAL_BANDS } from "./FIELD_GOAL_BANDS";
import { FIELD_GOAL_FRAMES } from "./FIELD_GOAL_FRAMES";
import { FIELD_GOAL_UNITS } from "./FIELD_GOAL_UNITS";
import { declareFieldGoal } from "./declareFieldGoal";

/**
 * Declare a rectangular goal. A sport gives the mouth, the bars, the frame's looks
 * and the net that the author leaves out; a goal of no sport is its author's own.
 */
export function createFieldGoalArchetype(
  params: AutoMovieArchetypeFieldGoal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFieldGoal.Affordance, Dimension> {
  const { kind, pocket: own, section, colors, mesh: _mesh, ...fixed } = params;
  const { name, ...frame } =
    kind === undefined
      ? { ...FIELD_GOAL_FRAMES.footballGoal, name: "goal" }
      : FIELD_GOAL_FRAMES[kind];
  const pocket = own === null ? null : { ...frame.pocket, ...own };
  return declareFieldGoal(
    {
      family: "fieldGoal",
      units: FIELD_GOAL_UNITS,
      seed,
      bands: kind === undefined ? undefined : FIELD_GOAL_BANDS[kind],
      limits: {
        width: authoredLimit("m", "A goal has a mouth between its posts."),
        height: authoredLimit("m", "A goal has a mouth under its crossbar."),
        bar: authoredLimit("m", "The posts and the crossbar have a thickness."),
        mass: authoredLimit("kg", "Weigh the complete assembly in kilograms."),
        ...(pocket === null
          ? {}
          : {
              lean: {
                unit: "m",
                minimum: 0,
                maximum: null,
                source:
                  "The rear net comes no farther forward at the ground than at the crossbar.",
              } as const,
            }),
      },
      laws:
        pocket === null
          ? undefined
          : {
              lean: { operator: "-", left: pocket.base, right: pocket.crest },
              slope: { type: "distance", offsets: ["height", "lean"] },
            },
      fixed,
    },
    params,
    {
      name,
      section: section ?? frame.section,
      color: colors?.frame ?? frame.color,
    },
    pocket,
  );
}

type Dimension = AutoMovieArchetypeFieldGoal.Dimension;
