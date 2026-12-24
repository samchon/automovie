import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { TABLEWARE_MODELS } from "./TABLEWARE_MODELS";
import { TABLEWARE_REFERENCE } from "./TABLEWARE_REFERENCE";
import { TABLEWARE_UNITS } from "./TABLEWARE_UNITS";

type Dimension = AutoMovieArchetypeTableware.Dimension;
type Kind = AutoMovieArchetypeTableware.Kind;

const ROUND: readonly Dimension[] = [
  "diameter",
  "foot",
  "height",
  "thickness",
  "mass",
];

const SIZES: Readonly<Record<Kind, readonly Dimension[]>> = {
  plate: ROUND,
  platter: [
    "length",
    "width",
    "footLength",
    "footWidth",
    "corner",
    "height",
    "thickness",
    "mass",
  ],
  saucer: ROUND,
};

/** A piece stands on six tenths of its diameter unless stated. Authored. */
const ROUND_LAWS = {
  foot: scaled<Dimension>(0.6, quantity<Dimension>("diameter")),
};

/** A platter flares by as much along its length as across its width. Authored. */
const PLATTER_LAWS = {
  footLength: difference<Dimension>(
    quantity<Dimension>("length"),
    scaled<Dimension>(0.3, quantity<Dimension>("width")),
  ),
  footWidth: scaled<Dimension>(0.7, quantity<Dimension>("width")),
};

/** What the parts of a piece need of one another; a kind without a size skips it. */
const FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { diameter: 1, foot: -1 },
    minimum: 0,
    reason: "The wall flares out from the foot.",
  },
  {
    terms: { length: 1, footLength: -1 },
    minimum: 0,
    reason: "The wall flares out from the foot along the length.",
  },
  {
    terms: { width: 1, footWidth: -1 },
    minimum: 0,
    reason: "The wall flares out from the foot across the width.",
  },
  {
    terms: { foot: 1, thickness: -2 },
    minimum: 0,
    reason: "The wall stands within the foot.",
  },
  {
    terms: { footWidth: 1, corner: -2, thickness: -2 },
    minimum: 0,
    reason: "The cut corners leave a side between them.",
  },
  {
    terms: { footLength: 1, corner: -2, thickness: -2 },
    minimum: 0,
    reason: "The cut corners leave a side along the length.",
  },
  {
    terms: { height: 1, thickness: -2 },
    minimum: 0,
    reason: "The wall rises above the floor.",
  },
];

/** The dimensions of a plate, a platter or a saucer and the read models. */
export function drawTableware(
  params: AutoMovieArchetypeTableware.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { kind, model } = params;
  const platter: boolean = kind === "platter";
  const option = (of: Kind): IAutoMovieModelOption<Dimension> => {
    const models: Readonly<
      Record<string, IAutoMovieModelOption<Dimension>>
    > = {
      ...Object.fromEntries(
        Object.entries<AutoMovieArchetypeTableware.Figures>(
          TABLEWARE_MODELS[of] ?? {},
        ).map(([name, figures]) => [name, { figures }]),
      ),
      // A seed picks a maker's piece, never the author's own.
      ...(model === "specimen"
        ? {
            specimen: {
              limits: authoredLimits<Dimension>(TABLEWARE_UNITS, {
                ...(of === "platter"
                  ? {
                      length: "Measure the platter's length.",
                      width: "Measure the platter's width.",
                    }
                  : { diameter: "Measure the plate across." }),
                height: "Measure the rim above the table.",
                mass: "Weigh the piece.",
              }),
            },
          }
        : {}),
    };
    return {
      limits: foreignLimits<Dimension>(
        TABLEWARE_UNITS,
        SIZES[kind],
        SIZES[of],
        `A ${of} has it.`,
      ),
      ...(of === "saucer"
        ? {}
        : { choices: { model: { value: model, options: models } } }),
    };
  };
  return withReference<Dimension>(
    {
      family: "tableware",
      units: TABLEWARE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      laws: openLaws<Dimension>(params, platter ? PLATTER_LAWS : ROUND_LAWS),
      limits: statedLimits<Dimension>(
        params,
        TABLEWARE_UNITS,
        platter
          ? {
              footLength: "The platter stands on its foot.",
              footWidth: "The platter stands on its foot.",
            }
          : { foot: "The piece stands on its foot." },
      ),
      constraints: FITS,
      choices: {
        kind: {
          value: kind,
          options: {
            plate: option("plate"),
            platter: option("platter"),
            saucer: option("saucer"),
          },
        },
      },
    },
    TABLEWARE_REFERENCE[kind],
  );
}
