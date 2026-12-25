import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { sheetOf } from "../yielding-parts/sheetOf";
import { PALETTE_FORMS } from "./PALETTE_FORMS";
import { PALETTE_SIZES } from "./PALETTE_SIZES";

/**
 * A flat board centred on the origin and held by one edge: on the thumb through
 * its hole, as a painter's palette is, or pinched, as a cloth that is sewn or a
 * ribbon that is cut.
 */
export function createPaletteArchetype(
  params: AutoMovieArchetypePalette.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePalette.Affordance, Dimension> {
  const { kind } = params;
  const form: AutoMovieArchetypePalette.IForm = {
    ...PALETTE_FORMS[kind],
    ...params.form,
  };
  const color: string = params.color ?? form.color;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const thickness = quantity<Dimension>("thickness");
  const held = quantity<Dimension>("held");
  const hold = difference<Dimension>(quantity("inset"), scaled(0.5, width));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: drawPalette(params, form),
    parts: [
      form.hole
        ? extrudedPart<Dimension>(
            "board",
            rectangleOutline(width, depth),
            thickness,
            color,
            [
              circleOutline(scaled(0.5, quantity("thumbHole")), {
                x: hold,
                y: 0,
              }),
            ],
          )
        : {
            // One flat sheet, which a staging can cut.
            id: "board",
            shape: { type: "box", width, height: thickness, depth },
            color,
            ...sheetOf(params.sheet, "x", ["grip"]),
          },
    ],
    connections: [
      {
        // The outline round a hole lies in its own X and Y.
        parent: { part: null, turn: { x: form.hole ? -90 : 0 } },
        child: { part: "board" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "board",
          axes: "model",
          offset: { x: hold, y: scaled(-0.5, thickness) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thickness,
        length: quantity("holdLength"),
      },
      {
        id: "face",
        at: {
          part: "board",
          axes: "model",
          offset: { x: scaled(0.5, held), y: scaled(0.5, thickness) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        // What the hand's breadth leaves of the board.
        width: difference(width, held),
        depth,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: form.material,
    },
  };
}

type Dimension = AutoMovieArchetypePalette.Dimension;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  width: "m",
  depth: "m",
  thickness: "m",
  held: "m",
  inset: "m",
  holdLength: "m",
  thumbHole: "m",
  mass: "kg",
};

/** Each kind's estimated sizes under the author's own; only a holed board has a hole's. */
function drawPalette(
  params: AutoMovieArchetypePalette.IParams,
  form: AutoMovieArchetypePalette.IForm,
): IAutoMovieModelDraw<Dimension> {
  const within = (
    reason: string,
    maximum: Dimension,
  ): IAutoMovieModelLimit<Dimension> => ({
    ...authoredLimit<Dimension>("m", reason),
    maximum,
  });
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    width: authoredLimit("m", "The board has a width."),
    depth: authoredLimit("m", "The board has a depth."),
    thickness: authoredLimit("m", "The board has a thickness."),
    mass: authoredLimit("kg", "The board has a mass."),
    held: {
      ...within("The hand leaves a working face.", "width"),
      open: "both",
    },
    inset: within("The hold lies in the band left to the hand.", "held"),
    holdLength: within("The hold lies on the board.", "depth"),
    ...(form.hole
      ? { thumbHole: within("Wood stays round the thumb hole.", "inset") }
      : {}),
  };
  return {
    family: "palette",
    units: UNITS,
    fixed: { ...PALETTE_SIZES[params.kind], ...params.fixed },
    limits,
    choices: {
      kind: {
        value: params.kind,
        options: { palette: {}, cloth: {}, ribbon: {} },
      },
      parts: foreignSizes<Dimension>(UNITS, Object.keys(limits) as Dimension[]),
    },
  };
}
