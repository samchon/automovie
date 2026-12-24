import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { CONTROL_BANDS } from "./CONTROL_BANDS";
import { CONTROL_LEVERS } from "./CONTROL_LEVERS";
import { CONTROL_RISE } from "./CONTROL_RISE";
import { CONTROL_SELECTOR } from "./CONTROL_SELECTOR";
import { CONTROL_UNITS } from "./CONTROL_UNITS";
import { declareControl } from "./declareControl";
import { declareSelectorDial } from "./declareSelectorDial";

/** Declare a ball lever or a selector dial. */
export function createControlArchetype(
  params: AutoMovieArchetypeControl.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeControl.Affordance, Dimension> {
  const { location: _location, id: _id, kind, lever, source, ...fixed } = params;
  const { head, proud, turn, mass } = CONTROL_SELECTOR;
  // A dial has no lever to choose, so one named beside it is reported.
  const none =
    lever === undefined ? undefined : { lever: { value: lever, options: {} } };
  const draw: IAutoMovieModelDeclaration<
    AutoMovieArchetypeControl.Affordance,
    Dimension
  >["draw"] = {
    family: "control",
    units: CONTROL_UNITS,
    seed,
    fixed:
      kind === "lever" ? { ...fixed, rise: params.rise ?? CONTROL_RISE } : fixed,
    ...statedOrPublished<Dimension>(CONTROL_BANDS, CONTROL_UNITS, params),
    constraints: kind === "lever" ? LEVER_ROWS : undefined,
    choices: {
      kind: {
        value: kind,
        options: {
          lever: {
            limits: {
              rise: {
                required: true,
                unit: "degrees",
                minimum: 0,
                maximum: 90,
                open: "maximum",
                source: "The arm leans off the panel, less than straight out.",
              },
              turn: optional("The lever turns so far from rest to its stop."),
              reverse: optional("The lever turns so far the other way."),
            },
            laws: {
              radius: { type: "projection", length: "length", angle: "rise" },
            },
            choices: {
              source: specimenChoice<Dimension>(source, {}, CONTROL_UNITS, undefined, {
                fixes: ["length", "knob", "arm", "hub", "bore", "mass"],
                choices: {
                  lever: {
                    value: lever,
                    options: Object.fromEntries(
                      Object.entries(CONTROL_LEVERS).map(([name, figures]) => [
                        name,
                        { figures },
                      ]),
                    ),
                  },
                },
              }),
            },
          },
          dial: {
            choices: {
              source: {
                value: source ?? "published",
                options: {
                  published: {
                    figures: { head, proud, turn, reverse: turn, mass },
                    choices: none,
                  },
                  specimen: {
                    // A head whose author states no way back turns one way.
                    fixed: { reverse: params.reverse ?? 0 },
                    limits: {
                      ...authoredLimits<Dimension>(CONTROL_UNITS, {
                        head: "The head has a diameter.",
                        proud: "The head stands off the panel.",
                        turn: "The dial turns so far from its middle to its stop.",
                        mass: "The dial has a mass.",
                      }),
                      reverse: {
                        unit: "degrees",
                        minimum: 0,
                        maximum: null,
                        source: "The dial turns so far the other way.",
                      },
                    },
                    choices: none,
                  },
                },
              },
            },
          },
        },
      },
    },
  };
  return kind === "dial"
    ? declareSelectorDial(draw, params)
    : declareControl(draw, params);
}

type Dimension = AutoMovieArchetypeControl.Dimension;

/** An angle the author may leave out, above zero where stated. */
function optional(source: string): IAutoMovieModelLimit<Dimension> {
  return {
    unit: "degrees",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source,
  };
}

const LEVER_ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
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
