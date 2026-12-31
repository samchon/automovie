import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePlyoBox } from "../../../../templates/gym/AutoMovieArchetypePlyoBox";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { dressOf } from "../sport-parts/dressOf";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/** A closed box of boards on the floor: four sides round a lid and a bottom. */
export function declarePlyoBoxPart(
  input: AutoMovieArchetypePlyoBox.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = 0.6,
    width = 0.7,
    depth = 0.55,
    // Plywood of 3/4 inch, an estimate.
    board = 0.75 * AutoMovieArchetypeUnits.INCH,
    massKg = 19,
    material = "wood",
  } = input;
  const { box: color } = { ...TRAINING_COLORS.plyoBox, ...input.colors };
  const within = (outer: Measure): Measure => MEASURE.less(outer, MEASURE.times(2, board));
  const ring = (x: Measure, y: Measure) =>
    ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(
      ([across, along]) => ({ x: MEASURE.times(across, x), y: MEASURE.times(along, y) }),
    );
  const panel = (name: "lid" | "bottom", y: Measure): IStandingBodies.IWeighed => ({
    shape: { type: "box", width: within(width), height: board, depth: within(depth) },
    at: [0, y, 0],
    material,
    color,
    weight: { type: "allocated" },
    drawing: dressOf(TRAINING_DRESSES.plyoBox, name),
  });
  return declareStandingBodies({
    base: "box",
    bodies: {
      box: {
        solids: {
          sides: {
            shape: {
              type: "extrusion",
              outer: ring(width, depth),
              holes: [ring(within(width), within(depth))],
              depth: height,
            },
            at: [0, MEASURE.times(0.5, height), 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            material,
            color,
            weight: { type: "allocated" },
          },
          lid: panel("lid", MEASURE.less(height, MEASURE.times(0.5, board))),
          bottom: panel("bottom", MEASURE.times(0.5, board)),
        },
        sites: {
          top: { at: [0, height, 0], surface: { type: "rectangle", width, depth } },
        },
      },
    },
    totalKg: massKg,
  });
}
