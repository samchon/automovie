import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { HIGH_JUMP_BANDS } from "../track-apparatus/HIGH_JUMP_BANDS";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { CROSSBAR_KG } from "./CROSSBAR_KG";
import { dressOf } from "./dressOf";

/**
 * A round bar along `X` about the origin with an end piece at either end, flat at the height
 * of the bar's middle, on which it lies.
 */
export function declareCrossbarPart(
  input: AutoMovieArchetypeHighJump.IBarParams = {},
): IAutoMoviePartAssembly {
  const { kind = "highJump" } = input;
  const size = (dimension: AutoMovieArchetypeHighJump.Dimension): IStandingBodies.Measure =>
    publishedSize(HIGH_JUMP_BANDS[kind][dimension]!);
  const {
    length = size("length"),
    diameter = size("diameter"),
    endLength = size("endLength"),
    endWidth = size("endWidth"),
    barKg = CROSSBAR_KG[kind],
  } = input;
  const colors = { ...TRACK_COLORS.highJump, ...input.colors };
  const matter = { material: "composite", weight: { type: "allocated" } } as const;
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const half: IStandingBodies.Measure = MEASURE.times(0.5, endWidth);
  const end = (side: 1 | -1): IStandingBodies.IWeighed => ({
    ...matter,
    color: colors.end,
    shape: {
      type: "extrusion",
      outer: [{ center: { x: 0, y: 0 }, radii: { x: half, y: half }, from: 0, to: 180 }],
      depth: endLength,
    },
    at: [MEASURE.times(MEASURE.times(0.5, side), MEASURE.less(length, endLength)), 0, 0],
    turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
  });
  return declareStandingBodies({
    base: "bar",
    bodies: {
      bar: {
        solids: {
          rod: {
            ...matter,
            color: colors.bar,
            shape: roundRod(MEASURE.less(length, MEASURE.times(2, endLength)), radius),
            at: [MEASURE.less(endLength, MEASURE.times(0.5, length)), 0, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            drawing: dressOf(TRACK_DRESSES.highJump, "crossbar"),
          },
          leftEnd: end(1),
          rightEnd: end(-1),
        },
        sites: {
          bar: {
            surface: { type: "span", length, radius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
    },
    totalKg: barKg,
  });
}
