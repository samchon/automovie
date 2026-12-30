import type {
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { pickSizes } from "../authored-measures/pickSizes";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { optionalLimit } from "../authored-measures/optionalLimit";
import { projected } from "../authored-measures/projected";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { CONTROL_BANDS } from "./CONTROL_BANDS";
import { CONTROL_LEVER_FIT } from "./CONTROL_LEVER_FIT";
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
    fixed: {
      ...pickSizes<Dimension, number>(params, Object.keys(CONTROL_UNITS) as Dimension[]),
      rise: params.rise ?? FIXTURE_SIZES.lever.rise,
    },
    bands: CONTROL_BANDS,
    limits: {
      rise: CONTROL_LEVER_FIT.rise,
      turn: optionalLimit(
        "degrees",
        "The lever turns so far from rest to its stop.",
      ),
      reverse: optionalLimit("degrees", "The lever turns so far the other way."),
    },
    laws: { radius: projected("length", "rise") },
    constraints: CONTROL_LEVER_FIT.constraints,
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
        "height",
        "length",
        "knob",
        "arm",
        "hub",
        "bore",
        "mass",
        "rise",
        "radius",
        "turn",
        "reverse",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeControl.Dimension;
