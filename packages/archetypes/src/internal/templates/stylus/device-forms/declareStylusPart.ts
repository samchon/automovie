import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStylus } from "../../../../templates/props/AutoMovieArchetypeStylus";
import { MEASURE } from "../authored-measures/MEASURE";
import { catalogueSizing } from "../authored-measures/catalogueSizing";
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
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of each pen's barrel with what it holds, kg/m³. With it the pen has the mass that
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
  params: AutoMovieArchetypeStylus.IPartParams,
): IAutoMoviePartAssembly {
  const model: AutoMovieArchetypeStylus.Model = params.model ?? "surfacePen";
  const { size, sizing } = catalogueSizing<AutoMovieArchetypeStylus.Dimension>(
    "stylus", model, STYLUS_UNITS,
    Object.fromEntries(Object.entries(STYLUS_MODELS).map(([name, row]) => [name, row.figures])),
    params,
    { ...STYLUS_REFERENCE, buttonTravel: TRAVEL },
  );
  const stated = Object.keys(STYLUS_UNITS) as AutoMovieArchetypeStylus.Dimension[];
  const resized = stated.some((key) => key !== "mass" && params[key] !== undefined);
  const kg = params.kg ?? (resized ? undefined : size.mass);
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
        eraser: rodPiece(radius, eraserLength, {
          matter: "rubber",
          ...stretch(0, eraserLength),
        }),
        barrel: rodPiece(radius, less(nose, eraserLength), {
          matter: "plastic",
          kgPerM3: BARREL[model],
          ...stretch(eraserLength, nose),
        }),
        nose: turnedPiece(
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
        // It reaches from the pen's axis, so that it stays in the barrel when pressed.
        button: boxPiece([buttonWidth, plus(radius, size.buttonRise), buttonLength], {
          matter: "plastic",
          on: "sideButton",
          at: [0, plus(radius, times(0.5, plus(radius, size.buttonRise))), buttonZ],
        }),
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
