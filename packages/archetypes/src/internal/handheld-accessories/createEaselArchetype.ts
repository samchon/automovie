import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeEasel } from "../../models/props/equipment/AutoMovieArchetypeEasel";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { EASEL_COLORS } from "./EASEL_COLORS";

type Dimension = AutoMovieArchetypeEasel.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

/** Estimated frame and canvas of an easel whose author states none. */
const FRAME = {
  rise: 0.2,
  bar: 0.03,
  ledge: 0.06,
  back: 0.5,
  depth: 0.02,
  canvasMass: 0.6,
} as const;

/**
 * An easel standing on the floor with a canvas upright on its ledge, the
 * canvas' face toward `-Z`. Two upright legs stand against the canvas' back, a
 * crossbar ties their tops, and the third leg hangs from it and stands behind.
 */
export function createEaselArchetype(
  params: AutoMovieArchetypeEasel.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeEasel.Affordance, Dimension> {
  const { location, id, colors: own, ...sizes } = params;
  const colors = { ...EASEL_COLORS, ...own };
  const width: Bind = quantity("width");
  const height: Bind = quantity("height");
  const centre: Bind = quantity("centre");
  const bar: Bind = quantity("bar");
  const half: Bind = scaled(0.5, bar);
  const canvasBack: Bind = scaled(0.5, quantity("depth"));
  const top: Bind = sum(sum(centre, scaled(0.5, height)), quantity("rise"));
  const crossbar: Anchor = { part: "crossbar", align: { x: "center" } };
  const sole: Bind = scaled(0.5, width);
  return {
    type: "model",
    location,
    id: id ?? "easel",
    name: "easel",
    draw: {
      family: "easel",
      fixed: { ...FRAME, ...sizes },
      // Where the folded third leg stops, behind the other two.
      laws: { folded: sum(canvasBack, scaled(1.5, bar)) },
      limits: {
        width: authoredLimit("m", "Measured width of the canvas."),
        height: authoredLimit("m", "Measured height of the canvas."),
        centre: authoredLimit("m", "Height of the canvas' centre."),
        mass: authoredLimit("kg", "Mass of the easel with its canvas."),
        rise: authoredLimit("m", "How far the legs rise above the canvas."),
        bar: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "width",
          open: "both",
          source: "The two front legs stand apart.",
        },
        ledge: {
          required: true,
          unit: "m",
          minimum: "depth",
          maximum: null,
          source: "The canvas stands on the ledge with its whole thickness.",
        },
        back: {
          ...authoredLimit("m", "The third leg stands behind the other two."),
          minimum: "folded",
        },
        depth: authoredLimit("m", "Thickness of the canvas on its frame."),
        canvasMass: {
          required: true,
          unit: "kg",
          minimum: 0,
          maximum: "mass",
          open: "both",
          source: "The canvas is a part of the whole mass.",
        },
      },
      units: {
        width: "m",
        height: "m",
        centre: "m",
        mass: "kg",
        rise: "m",
        bar: "m",
        ledge: "m",
        back: "m",
        depth: "m",
        canvasMass: "kg",
        folded: "m",
      },
    },
    relations: [{ type: "above", things: ["ledge"] }],
    fits: [{ parts: ["crossbar", "legBack"], depth: half }],
    parts: [
      boxPart("leg-1", bar, top, bar, colors.wood),
      boxPart("leg1", bar, top, bar, colors.wood),
      boxPart("crossbar", difference(width, bar), bar, bar, colors.wood),
      {
        id: "legBack",
        shape: {
          type: "strut",
          radius: half,
          from: crossbar,
          to: { part: null, offset: { y: half, z: quantity("back") } },
          round: true,
        },
        color: colors.wood,
      },
      boxPart(
        "ledge",
        sum(width, scaled(2, bar)),
        bar,
        quantity("ledge"),
        colors.wood,
      ),
      {
        id: "canvas",
        shape: { type: "box", width, height, depth: quantity("depth") },
        color: colors.canvas,
        mass: quantity("canvasMass"),
      },
    ],
    connections: [
      // The legs and the ledge meet the back of the canvas, and the canvas
      // stands on the ledge.
      placeAt("leg-1", { x: scaled(-1, sole), z: canvasBack }, { y: "min", z: "min" }),
      placeAt("leg1", { x: sole, z: canvasBack }, { y: "min", z: "min" }),
      placeAt("crossbar", { y: top, z: canvasBack }, { y: "max", z: "min" }),
      placeAt("canvas", { y: centre }),
      {
        parent: { part: "canvas", align: { y: "min", z: "max" } },
        child: { part: "ledge", align: { y: "max", z: "max" } },
      },
    ],
    joints: [
      {
        // The third leg folds against the other two for carrying.
        id: "fold",
        kind: "hinge",
        at: {
          ...crossbar,
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: {
          point: { part: "legBack", align: { y: "max" } },
          plane: {
            part: null,
            offset: { z: quantity("folded") },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
        carries: ["legBack"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "canvas",
        at: {
          part: "canvas",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width,
        depth: height,
      },
    ]),
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
