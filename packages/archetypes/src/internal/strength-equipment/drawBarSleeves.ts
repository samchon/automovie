import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_SLEEVE_UNITS } from "./BAR_SLEEVE_UNITS";
import type { BarSleeveDimension } from "./BarSleeveDimension";
import type { IBarSleeveParams } from "./IBarSleeveParams";

/** The author's values, limits, whole length and fit of a bar's two sleeves. */
export function drawBarSleeves(
  params: IBarSleeveParams,
): Required<Pick<IAutoMovieModelDraw<Dimension>, "fixed" | "limits" | "laws">> & {
  readonly constraints: readonly IAutoMovieModelConstraint<Dimension>[];
} {
  const { discs } = params;
  return {
    fixed: {
      between: params.between, collar: params.collar, loadable: params.loadable, sleeve: params.sleeve,
      load: discs?.load, stack: discs?.stack, disc: discs?.disc,
    },
    limits: {
      ...authoredLimits<Dimension>(BAR_SLEEVE_UNITS, {
        between: "The hands hold the bar between its collars.",
        collar: "A collar stops the first plate.",
        loadable: "A sleeve takes plates.",
        sleeve: "A sleeve is round.",
        ...(discs === undefined ? {} : { load: "The discs are weighed.", stack: "The discs have a thickness." }),
      }),
      ...(discs === undefined
        ? {}
        : {
            disc: {
              ...authoredLimit<Dimension>("m", "A disc goes round its sleeve."),
              minimum: "sleeve" as const,
            },
          }),
    },
    laws: {
      length: sum(
        quantity<Dimension>("between"),
        scaled(2, sum(quantity<Dimension>("collar"), quantity<Dimension>("loadable"))),
      ),
    },
    constraints: discs === undefined
      ? []
      : [{ terms: { stack: 1, loadable: -1 }, maximum: 0, reason: "Each stack fits on its sleeve." }],
  };
}

type Dimension = BarSleeveDimension;
