import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { DESKTOP_KEYBOARD_MODELS } from "./DESKTOP_KEYBOARD_MODELS";
import type { IKeyboardHardwareInputs } from "./IKeyboardHardwareInputs";
import { KEYBOARD_HARDWARE_UNITS } from "./KEYBOARD_HARDWARE_UNITS";
import { LAPTOP_MODELS } from "./LAPTOP_MODELS";

type Dimension = AutoMovieArchetypeDesktopKeyboard.Dimension;

/** The hardware read here. */
type Kind = "keyboard" | "laptop";

/** What the draw of one kind takes. */
interface IKind {
  /** What a maker states and an author's own one states too. */
  fixes: readonly Dimension[];

  /** The makers' models by name. */
  models: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The bounds beyond those that every kind has. */
  limits: IAutoMovieModelDraw<Dimension>["limits"];

  /** The sizes that follow from others. */
  laws: IAutoMovieModelDraw<Dimension>["laws"];
}

const KINDS: Readonly<Record<Kind, Readonly<IKind>>> = {
  keyboard: {
    fixes: ["width", "depth", "height", "mass"],
    models: DESKTOP_KEYBOARD_MODELS,
    limits: {},
    laws: {},
  },
  laptop: {
    fixes: ["width", "depth", "closedHeight", "mass"],
    models: LAPTOP_MODELS,
    limits: {
      lidThickness: {
        required: true,
        minimum: 0,
        maximum: "closedHeight",
        open: "both",
        unit: "m",
        source: "The deck and display both have positive thickness.",
      },
      lidMass: {
        required: true,
        minimum: 0,
        maximum: "mass",
        open: "both",
        unit: "kg",
        source: "Display assembly within the weighed laptop.",
      },
      opening: {
        required: true,
        minimum: 0,
        maximum: 180,
        open: "minimum",
        unit: "degrees",
        source: "Opening from closed to flat.",
      },
    },
    laws: {
      height: {
        operator: "-",
        left: { dimension: "closedHeight" },
        right: { dimension: "lidThickness" },
      },
    },
  },
};

/**
 * The dimensions of a keyboard or a laptop: a maker's model whole, or the
 * author's own sizes.
 *
 * @param field The size of all its keys together, metres.
 */
export function drawKeyboardHardware(
  kind: Kind,
  params: IKeyboardHardwareInputs,
  field: Readonly<Record<"width" | "depth", number>>,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { fixes, models, limits, laws } = KINDS[kind];
  return {
    family: kind,
    units: KEYBOARD_HARDWARE_UNITS,
    seed,
    fixed: params,
    limits: {
      margin: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Inset from the typing edge and sides.",
      },
      ...limits,
    },
    laws,
    constraints: [
      {
        terms: { depth: 1, margin: -1 },
        minimum: field.depth,
        reason: "All key rows fit behind the typing edge.",
      },
      {
        terms: { width: 1, margin: -2 },
        minimum: field.width,
        reason: "All key blocks fit between the side margins.",
      },
    ],
    choices: {
      sizes: specimenChoice<Dimension>(
        params.sizes,
        {},
        KEYBOARD_HARDWARE_UNITS,
        undefined,
        {
          choices: {
            model: {
              value: params.model,
              options: Object.fromEntries(
                Object.entries(models).map(([model, figures]) => [
                  model,
                  { figures },
                ]),
              ),
            },
          },
          fixes,
        },
      ),
    },
  };
}
