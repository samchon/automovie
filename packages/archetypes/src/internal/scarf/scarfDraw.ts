import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SCARF_UNITS } from "./SCARF_UNITS";

type Dimension = AutoMovieArchetypeScarf.Dimension;

const CLOTH = {
  length: "A scarf has a length.",
  width: "A scarf has a width.",
  thickness: "The weave has a thickness.",
  arealMass: "The cloth has a weight.",
};

/** Cloth dimensions shared by the loose panel and all gathered forms. */
export const FLAT_SCARF_DRAW = {
  family: "scarf",
  units: SCARF_UNITS,
  limits: authoredLimits(SCARF_UNITS, CLOTH),
};

/** The compiler gives the right tail the length left after the roll and the left tail. */
export function scarfDraw(knotted: boolean, turn: number): IAutoMovieModelDraw<Dimension> {
  const roll = scaled(0.5, quantity("gatherDiameter"));
  const knotSize = quantity("knotSize");
  return {
    family: "scarf",
    units: SCARF_UNITS,
    limits: authoredLimits(SCARF_UNITS, {
      ...CLOTH,
      neckRadius: "The roll goes round a neck.",
      gatherDiameter: "Gathered cloth has a thickness.",
      tailWidth: "A folded tail has a width.",
      leftTailLength: "The left end hangs down.",
      ...(knotted
        ? {
            knotSize: "A knot has a size.",
            knotCut: "A knot has round corners.",
          }
        : {}),
    }),
    laws: {
      wrapRadius: sum(quantity("neckRadius"), roll),
      wound: scaled(scaled<never>(turn, quotient<never>(Math.PI, 180)), quantity("wrapRadius")),
      rightTailLength: difference(
        difference(quantity("length"), quantity("wound")),
        quantity("leftTailLength"),
      ),
      ...(knotted ? { knotCut: scaled(0.125, knotSize) } : {}),
    },
    constraints: [
      {
        terms: { rightTailLength: 1 },
        minimum: 0,
        open: "minimum",
        reason: "What the neck and the left end leave hangs below the roll.",
      },
      {
        terms: { width: 1, tailWidth: -1 },
        minimum: 0,
        reason: "A tail is folded from the cloth's width.",
      },
      ...(knotted
        ? [
            {
              terms: { knotSize: 1, gatherDiameter: -1 },
              minimum: 0,
              reason: "The knot closes round the roll.",
            },
            {
              terms: { knotSize: 0.5, knotCut: -1 },
              minimum: 0,
              reason: "The knot keeps a face between its corners.",
            },
          ]
        : []),
    ],
  };
}
