import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { optionalLimit } from "../authored-measures/optionalLimit";
import { projected } from "../authored-measures/projected";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { CONTROL_BANDS } from "./CONTROL_BANDS";
import { CONTROL_LEVERS } from "./CONTROL_LEVERS";
import { CONTROL_UNITS } from "./CONTROL_UNITS";
import { FIXTURE_SIZES } from "./FIXTURE_SIZES";

/** The sizes of a ball lever: one of its maker's, or its author's own. */
export function drawLever(
  params: AutoMovieArchetypeControl.ILeverParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "control",
    units: CONTROL_UNITS,
    seed,
    fixed: { ...params, rise: params.rise ?? FIXTURE_SIZES.lever.rise },
    bands: CONTROL_BANDS,
    limits: {
      rise: {
        required: true,
        unit: "degrees",
        minimum: 0,
        maximum: 90,
        open: "maximum",
        source: "The arm leans off the panel, less than straight out.",
      },
      turn: optionalLimit(
        "degrees",
        "The lever turns so far from rest to its stop.",
      ),
      reverse: optionalLimit("degrees", "The lever turns so far the other way."),
    },
    laws: { radius: projected("length", "rise") },
    constraints: ROWS,
    choices: {
      source: specimenChoice<Dimension>(
        params.source,
        {},
        CONTROL_UNITS,
        undefined,
        {
          fixes: ["length", "knob", "arm", "hub", "bore", "mass"],
          choices: {
            lever: {
              value: params.lever,
              options: Object.fromEntries(
                Object.entries(CONTROL_LEVERS).map(([name, figures]) => [
                  name,
                  { figures },
                ]),
              ),
            },
          },
        },
      ),
      parts: foreignSizes(CONTROL_UNITS, [
        "height", "length", "knob", "arm", "hub", "bore", "mass", "rise",
        "radius", "turn", "reverse",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeControl.Dimension;

const ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { hub: 1, arm: -1 },
    minimum: 0,
    reason: "The arm is no thicker than the hub it stands in.",
  },
  {
    terms: { knob: 1, arm: -1 },
    minimum: 0,
    reason: "The knob is no thinner than the arm it stands on.",
  },
  {
    terms: { length: 1, hub: -0.5, knob: -0.5 },
    minimum: 0,
    reason: "The knob lies beyond the hub.",
  },
];
