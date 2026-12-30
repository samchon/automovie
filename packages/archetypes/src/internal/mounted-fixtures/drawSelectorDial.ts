import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { CONTROL_BANDS } from "./CONTROL_BANDS";
import { CONTROL_SELECTOR } from "./CONTROL_SELECTOR";
import { CONTROL_UNITS } from "./CONTROL_UNITS";

/** The sizes of a selector dial: its maker's, or its author's own. */
export function drawSelectorDial(
  params: AutoMovieArchetypeControl.IDialParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { head, proud, turn, mass } = CONTROL_SELECTOR;
  // A dial has no lever to choose, so one named beside it is reported.
  const none =
    params.lever === undefined
      ? undefined
      : { lever: { value: params.lever, options: {} } };
  return {
    family: "control",
    units: CONTROL_UNITS,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(CONTROL_UNITS) as Dimension[]),
    bands: CONTROL_BANDS,
    choices: {
      source: {
        value: params.source ?? "published",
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
      parts: foreignSizes(CONTROL_UNITS, [
        "height", "head", "proud", "turn", "reverse", "mass",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeControl.Dimension;
