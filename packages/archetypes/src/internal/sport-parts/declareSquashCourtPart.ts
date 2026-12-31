import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { SQUASH_COURT_REFERENCE } from "../sport-implements/SQUASH_COURT_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A squash court enclosure centred on the floor at the origin: front wall at `+Z` to its
 * out line, sloping side walls falling to the back wall, and the front tin.
 */
export function declareSquashCourtPart(
  input: AutoMovieArchetypeSquashCourt.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length = SQUASH_COURT_REFERENCE.length,
    width = SQUASH_COURT_REFERENCE.width,
    front = SQUASH_COURT_REFERENCE.front,
    back = SQUASH_COURT_REFERENCE.back,
    tin = SQUASH_COURT_REFERENCE.tin,
    tinDepth = SQUASH_COURT_REFERENCE.tinDepth,
    short = SQUASH_COURT_REFERENCE.short,
    thickness = SQUASH_COURT_REFERENCE.thickness,
    massKg = 20000,
  } = input;
  const colors = { ...SPORT_COLORS.squashCourt, ...input.colors };

  const halfL: Measure = MEASURE.times(0.5, length);
  const rear: Measure = MEASURE.times(-1, halfL);
  const halfT: Measure = MEASURE.times(0.5, thickness);
  const outerW: Measure = MEASURE.plus(width, MEASURE.times(2, thickness));
  const sideX: Measure = MEASURE.times(0.5, MEASURE.plus(width, thickness));
  const sideWallShape: IStandingBodies.ISolid["shape"] = {
    type: "extrusion",
    outer: [
      { x: rear, y: 0 },
      { x: halfL, y: 0 },
      { x: halfL, y: front },
      { x: rear, y: back },
    ],
    depth: thickness,
  };

  return declareStandingBodies({
    base: "court",
    bodies: {
      court: {
        solids: {
          frontWall: {
            material: "concrete",
            color: colors.walls,
            weight: { type: "allocated" },
            shape: { type: "box", width: outerW, height: front, depth: thickness },
            at: [0, MEASURE.times(0.5, front), MEASURE.plus(halfL, halfT)],
          },
          backWall: {
            material: "concrete",
            color: colors.walls,
            weight: { type: "allocated" },
            shape: { type: "box", width: outerW, height: back, depth: thickness },
            at: [0, MEASURE.times(0.5, back), MEASURE.times(-1, MEASURE.plus(halfL, halfT))],
          },
          leftWall: {
            material: "concrete",
            color: colors.walls,
            weight: { type: "allocated" },
            shape: sideWallShape,
            at: [sideX, 0, 0],
            turn: turnedFrame("y", -90),
          },
          rightWall: {
            material: "concrete",
            color: colors.walls,
            weight: { type: "allocated" },
            shape: sideWallShape,
            at: [MEASURE.times(-1, sideX), 0, 0],
            turn: turnedFrame("y", -90),
          },
          tin: {
            material: "steel",
            color: colors.tin,
            weight: { type: "allocated" },
            shape: { type: "box", width, height: tin, depth: tinDepth },
            at: [0, MEASURE.times(0.5, tin), MEASURE.less(halfL, MEASURE.times(0.5, tinDepth))],
            drawing: dressOf(SPORT_DRESSES.squashCourt, "tin"),
          },
        },
        sites: {
          face: {
            at: [0, MEASURE.times(0.5, front), halfL],
            surface: { type: "point" },
          },
          back: {
            at: [0, MEASURE.times(0.5, back), rear],
            surface: { type: "point" },
          },
          tin: {
            at: [0, tin, MEASURE.less(halfL, tinDepth)],
            surface: { type: "point" },
          },
          t: {
            at: [0, 0, MEASURE.less(halfL, short)],
            surface: { type: "point" },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
