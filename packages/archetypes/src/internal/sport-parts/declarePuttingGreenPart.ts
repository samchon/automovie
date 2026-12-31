import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { MEASURE } from "../authored-measures/MEASURE";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { PUTTING_GREEN_HOLE } from "../field-and-court/PUTTING_GREEN_HOLE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A square putting green with its turf surface at `y = 0` and a sunken golf cup at the centre.
 */
export function declarePuttingGreenPart(
  input: AutoMovieArchetypePuttingGreen.IPartParams = {},
): IAutoMoviePartAssembly {
  const side: Measure = input.side ?? 6;
  const massKg: Measure = input.massKg ?? 1000;
  const hole = { ...PUTTING_GREEN_HOLE, ...input.hole };
  const colors = { ...COURT_COLORS.puttingGreen, ...input.colors };

  const halfSide: Measure = MEASURE.times(0.5, side);
  const negHalf: Measure = MEASURE.times(-1, halfSide);
  const cupR: Measure = MEASURE.times(0.5, hole.diameter);
  const turfDepth: Measure = MEASURE.plus(hole.depth, hole.floor);

  return declareStandingBodies({
    base: "green",
    bodies: {
      green: {
        solids: {
          turf: {
            material: "fabric",
            color: colors.turf,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              outer: [
                { x: negHalf, y: negHalf },
                { x: halfSide, y: negHalf },
                { x: halfSide, y: halfSide },
                { x: negHalf, y: halfSide },
              ],
              holes: [
                [
                  {
                    center: { x: 0, y: 0 },
                    radii: { x: cupR, y: cupR },
                    from: 0,
                    to: 360,
                  },
                ],
              ],
              depth: turfDepth,
            },
            at: [0, MEASURE.times(-0.5, turfDepth), 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
          },
          cupBottom: {
            material: "plastic",
            color: colors.cup,
            weight: { type: "allocated" },
            shape: roundRod(hole.floor, cupR),
            at: [0, MEASURE.times(-1, turfDepth), 0],
            drawing: dressOf(COURT_DRESSES.puttingGreen, "cupBottom"),
          },
        },
        sites: {
          green: {
            at: [0, 0, 0],
            surface: { type: "rectangle", width: side, depth: side },
          },
          cup: {
            at: [0, 0, 0],
            surface: { type: "round", radius: cupR },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
