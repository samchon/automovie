import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { TABLEWARE_MODELS } from "./TABLEWARE_MODELS";
import { TABLEWARE_UNITS } from "./TABLEWARE_UNITS";

type Dimension = AutoMovieArchetypeTableware.Dimension;

/** The read models by kind; most kinds have none. */
const LISTED: Readonly<
  Partial<Record<AutoMovieArchetypeTableware.Kind, Readonly<Record<string, AutoMovieArchetypeTableware.Figures>>>>
> = TABLEWARE_MODELS;
type Outline = AutoMovieArchetypeTableware.IForm["outline"];

/** The sizes of a piece's outline, beside its height, thickness and mass. */
const SIZES: Readonly<Record<Outline, readonly Dimension[]>> = {
  round: ["diameter", "foot"],
  rectangular: ["length", "width", "footLength", "footWidth", "corner"],
};

/**
 * How far a wall flares where its author does not say. Estimated: a round piece
 * stands on six tenths of its diameter, and a rectangular one flares by as much
 * along its length as across its width.
 */
const FEET: Readonly<
  Record<Outline, NonNullable<IAutoMovieModelDraw<Dimension>["laws"]>>
> = {
  round: { foot: scaled<Dimension>(0.6, quantity<Dimension>("diameter")) },
  rectangular: {
    footLength: difference<Dimension>(
      quantity<Dimension>("length"),
      scaled<Dimension>(0.3, quantity<Dimension>("width")),
    ),
    footWidth: scaled<Dimension>(0.7, quantity<Dimension>("width")),
  },
};

/** What a read model measures, and the author of a piece of their own. */
const MEASURED: Readonly<
  Record<Outline, Readonly<Partial<Record<Dimension, string>>>>
> = {
  round: { diameter: "Measure the piece across." },
  rectangular: {
    length: "Measure the piece's length.",
    width: "Measure the piece's width.",
  },
};

/** What the parts of a piece need of one another; one without a size skips it. */
const FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { diameter: 1, foot: -1 },
    minimum: 0,
    reason: "The hands hold the rim, the piece's widest place.",
  },
  {
    terms: { length: 1, footLength: -1 },
    minimum: 0,
    reason: "The hands hold the rim at both ends of the piece's length.",
  },
  {
    terms: { width: 1, footWidth: -1 },
    minimum: 0,
    reason: "The rim is as wide as the foot, so its cut corners leave a side too.",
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

/**
 * The dimensions of a flat piece and the read models of a named one.
 *
 * @param reference What a named piece measures where its author says nothing.
 */
export function drawTableware(
  params: AutoMovieArchetypeTableware.IParams,
  { outline }: AutoMovieArchetypeTableware.IForm,
  reference: Readonly<Partial<Record<Dimension, number>>>,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const models:
    | Readonly<Record<string, AutoMovieArchetypeTableware.Figures>>
    | undefined =
    params.kind === undefined ? undefined : LISTED[params.kind];
  const measured: Readonly<Partial<Record<Dimension, string>>> = {
    ...MEASURED[outline],
    height: "Measure the rim above the table.",
    mass: "Weigh the piece.",
  };
  const feet = FEET[outline];
  return withReference<Dimension>(
    {
      family: "tableware",
      units: TABLEWARE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      laws: feet,
      limits: authoredLimits<Dimension>(TABLEWARE_UNITS, {
        ...Object.fromEntries(
          Object.keys(feet).map((size) => [size, "The piece stands on its foot."]),
        ),
        ...(models === undefined ? measured : {}),
        thickness: "The floor and the wall have a thickness.",
        ...(outline === "rectangular"
          ? { corner: "Measure what is cut from each side at a corner." }
          : {}),
      }),
      constraints: FITS,
      choices: {
        parts: foreignSizes<Dimension>(TABLEWARE_UNITS, [
          ...SIZES[outline],
          "height",
          "thickness",
          "mass",
        ]),
        ...(models === undefined
          ? {}
          : {
              model: modelChoice<Dimension>(
                params.model,
                models,
                TABLEWARE_UNITS,
                measured,
              ),
            }),
      },
    },
    reference,
  );
}
