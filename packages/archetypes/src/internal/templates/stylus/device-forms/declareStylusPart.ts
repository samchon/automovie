import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelOption,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStylus } from "../../../../templates/props/AutoMovieArchetypeStylus";
import { MEASURE } from "../authored-measures/MEASURE";
import { STYLUS_COLORS } from "../digital-stylus/STYLUS_COLORS";
import { STYLUS_MODELS } from "../digital-stylus/STYLUS_MODELS";
import { STYLUS_REFERENCE } from "../digital-stylus/STYLUS_REFERENCE";
import { STYLUS_UNITS } from "../digital-stylus/STYLUS_UNITS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Dim = AutoMovieArchetypeStylus.Dimension;

const { plus, less, times } = MEASURE;

/**
 * Density of each pen's barrel with what it holds, kg/m쨀. With it the pen has the mass that
 * its source states: the slim one is metal round a battery, the other a hollow of plastic.
 */
const BARREL: Readonly<Record<AutoMovieArchetypeStylus.Model, number>> = {
  surfacePen: 2165,
  proPen2: 507,
};

/** Middle of the switch's travel in the datasheet of `STYLUS_TRAVEL_SOURCE`, metres. */
const TRAVEL: number = 0.00025;

/** A pen lying along `+Z` with its eraser at zero and its side button on top. */
export function declareStylusPart(
  params: AutoMovieArchetypeStylus.IPartParams = {},
): IAutoMoviePartAssembly {
  const isSpecimen = params.sizes === "specimen";
  const model: AutoMovieArchetypeStylus.Model = params.model ?? "surfacePen";
  const colors = { ...STYLUS_COLORS, ...params.colors };
  const defaults: Readonly<Record<Dim, Measure>> = {
    ...STYLUS_REFERENCE,
    ...STYLUS_MODELS[model].figures,
    buttonTravel: TRAVEL,
  };
  const stated = Object.keys(STYLUS_UNITS) as Dim[];
  const bindings: Partial<Record<Dim, Measure>> = {};
  const size = {} as Record<Dim, Measure>;
  for (const key of stated) {
    size[key] = { dimension: key };
    const value = key === "mass" ? params.kg : params[key];
    if (value !== undefined) bindings[key] = value;
    else if (isSpecimen || !(key in STYLUS_MODELS[model].figures)) bindings[key] = defaults[key];
  }
  const resized = stated.some((key) => key !== "mass" && params[key] !== undefined);
  const kg = params.kg ?? (resized ? undefined : STYLUS_MODELS[model].figures.mass);
  const options: Record<string, IAutoMovieModelOption<Dim>> = Object.fromEntries(
    Object.entries(STYLUS_MODELS).map(([name, row]) => [name, { figures: row.figures }]),
  );
  const constraints: IAutoMovieModelConstraint<Dim>[] = [
    ...(isSpecimen && params.model !== undefined
      ? [
          {
            terms: { length: 1 },
            maximum: -1,
            reason: "A specimen stylus does not name a model.",
          },
        ]
      : []),
    {
      terms: { buttonSetback: 1, buttonLength: -0.5, noseLength: -1 },
      minimum: 0,
      reason: "The side button clears the nose.",
    },
    {
      terms: { length: 1, buttonSetback: -1, buttonLength: -0.5, eraserLength: -1 },
      minimum: 0,
      reason: "The side button clears the eraser.",
    },
  ];
  const sizing: Pick<IAutoMoviePartUse, "bindings" | "draw"> = {
    bindings,
    draw: {
      family: "stylus",
      units: STYLUS_UNITS,
      ...(isSpecimen ? {} : { choices: { model: { value: model, options } } }),
      constraints,
      unseeded: "midpoint",
    },
  };
  const { length, noseLength, eraserLength, buttonWidth, buttonLength } = size;
  const radius: Measure = times(0.5, size.diameter);
  const nose: Measure = less(length, noseLength);
  const buttonZ: Measure = less(length, size.buttonSetback);
  const buttonTop: IObjectPart.Point = [0, plus(size.diameter, size.buttonRise), buttonZ];
  const held: Measure = plus(buttonZ, times(0.5, buttonLength));
  const stretch = (from: Measure, to: Measure) =>
    ({
      at: [0, radius, times(0.5, plus(from, to))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }) as const;
  const pen = declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        eraser: {
          ...rodPiece(radius, eraserLength, {
            matter: "rubber",
            ...stretch(0, eraserLength),
          }),
          color: colors.eraser,
        },
        barrel: {
          ...rodPiece(radius, less(nose, eraserLength), {
            matter: "plastic",
            kgPerM3: BARREL[model],
            ...stretch(eraserLength, nose),
          }),
          color: colors.barrel,
        },
        nose: {
          ...turnedPiece(
            [
              { y: 0, radius },
              { y: noseLength, radius: 0 },
            ],
            {
              matter: "plastic",
              at: [0, radius, nose],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
            },
          ),
          color: colors.nose,
        },
        // It reaches from the pen's axis, so that it stays in the barrel when pressed.
        button: {
          ...boxPiece([buttonWidth, plus(radius, size.buttonRise), buttonLength], {
            matter: "plastic",
            on: "sideButton",
            at: [0, plus(radius, times(0.5, plus(radius, size.buttonRise))), buttonZ],
          }),
          color: colors.button,
        },
      },
      PROP_DETAILS.stylus,
    ),
    moves: {
      sideButton: {
        type: "slide",
        range: [0, size.buttonTravel],
        at: buttonTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    sites: {
      grip: bodyGrip(
        [0, radius, times(0.5, plus(held, nose))],
        "z+y",
        less(nose, held),
        radius,
        { matter: "plastic" },
      ),
      tip: {
        at: [0, radius, length],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "plastic",
      },
      eraserEnd: {
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius },
        matter: "rubber",
      },
      sideButton: {
        at: buttonTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: buttonWidth, depth: buttonLength },
        matter: "plastic",
      },
      sideButtonPush: {
        at: buttonTop,
        surface: { type: "rectangle", width: buttonWidth, depth: buttonLength },
        matter: "plastic",
        on: "sideButton",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(pen, sizing) },
    joins: {},
    ...forwarded("drawn", pen),
  });
}
