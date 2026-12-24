import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { sheetOf } from "../yielding-parts/sheetOf";
import { PALETTE_SIZES } from "./PALETTE_SIZES";

/**
 * A flat board centred on the origin and held by one edge: a painter's palette
 * on the thumb, a piece of cloth pinched at its edge while it is sewn, or a
 * ribbon's length stretched for a ceremonial cut.
 */
export function createPaletteArchetype(
  params: AutoMovieArchetypePalette.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePalette.Affordance, Dimension> {
  const { kind } = params;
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
    draw: drawPalette(params),
    parts: [
      kind === "palette"
        ? extrudedPart<Dimension>(
            "board",
            rectangleOutline(width, depth),
            thickness,
            "#b8925a",
            [
              circleOutline(scaled(0.5, quantity("thumbHole")), {
                x: hold,
                y: 0,
              }),
            ],
          )
        : {
            // @todo Waits for the engine to part a sheet along a cut and to
            //   pierce it. Then a needle and scissors open this part.
            id: "board",
            shape: { type: "box", width, height: thickness, depth },
            color: "#d9d2c3",
            ...sheetOf(params.sheet, "x", ["hold"]),
          },
    ],
    connections: [
      {
        // The palette's outline lies in its own X and Y.
        parent: { part: null, turn: { x: kind === "palette" ? -90 : 0 } },
        child: { part: "board" },
      },
    ],
    sites: touching([
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "board",
          axes: "model",
          offset: { x: hold, y: scaled(-0.5, thickness) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
        length: quantity("holdLength"),
      },
      {
        id: "face",
        kind: "surface",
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
      material: kind === "palette" ? "wood" : "felt",
    },
  };
}

type Dimension = AutoMovieArchetypePalette.Dimension;

/** Each kind's authored sizes under the author's own; only a palette has a hole. */
function drawPalette(
  params: AutoMovieArchetypePalette.IParams,
): IAutoMovieModelDraw<Dimension, { kind: AutoMovieArchetypePalette.Kind }> {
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
  };
  return {
    family: "palette",
    units: {
      width: "m",
      depth: "m",
      thickness: "m",
      held: "m",
      inset: "m",
      holdLength: "m",
      thumbHole: "m",
      mass: "kg",
    },
    fixed: { ...PALETTE_SIZES[params.kind], ...params.fixed },
    choices: {
      kind: {
        value: params.kind,
        options: {
          palette: {
            limits: {
              ...limits,
              thumbHole: within("Wood stays round the thumb hole.", "inset"),
            },
          },
          cloth: { limits },
          ribbon: { limits },
        },
      },
    },
  };
}
