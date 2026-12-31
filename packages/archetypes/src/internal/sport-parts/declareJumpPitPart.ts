import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { JUMP_PIT_BANDS } from "../track-apparatus/JUMP_PIT_BANDS";
import { JUMP_PIT_REFERENCE } from "../track-apparatus/JUMP_PIT_REFERENCE";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { dressOf } from "./dressOf";

/** How far the sand reaches in each event, metres: the least that each rule allows, or a little over. */
const REACH: Readonly<Record<AutoMovieArchetypeJumpPit.Kind, number>> = {
  longJump: 10,
  tripleJump: 22,
};

/** Dry loose sand, kilograms per cubic metre, estimated. */
const SAND_DENSITY = 1600;

/** The take-off board with its far edge on the origin and the sand beyond it, both level with the runway. */
export function declareJumpPitPart(
  input: AutoMovieArchetypeJumpPit.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "longJump", pressed } = input;
  const rule: Readonly<Partial<Record<AutoMovieArchetypeJumpPit.Dimension, number>>> =
    JUMP_PIT_REFERENCE[kind];
  const size = (dimension: AutoMovieArchetypeJumpPit.Dimension): IStandingBodies.Measure =>
    rule[dimension] ?? publishedSize(JUMP_PIT_BANDS[kind][dimension]!);
  const {
    boardLength = size("boardLength"),
    boardWidth = size("boardWidth"),
    boardDepth = size("boardDepth"),
    gap = size("gap"),
    reach = REACH[kind],
    width = size("width"),
    sandDepth = 0.3,
  } = input;
  const colors = { ...TRACK_COLORS.jumpPit, ...input.colors };
  const length: IStandingBodies.Measure = MEASURE.less(reach, gap);
  const near: IStandingBodies.Measure = MEASURE.times(-0.5, boardWidth);
  const far: IStandingBodies.Measure = MEASURE.times(0.5, MEASURE.plus(gap, reach));
  return declareStandingBodies({
    base: "pit",
    bodies: {
      pit: {
        solids: {
          board: {
            material: "wood",
            color: colors.board,
            weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.pine },
            shape: { type: "box", width: boardLength, height: boardDepth, depth: boardWidth },
            at: [0, MEASURE.times(-0.5, boardDepth), near],
            drawing: dressOf(TRACK_DRESSES.jumpPit, "board"),
          },
          sand: {
            material: "sand",
            color: colors.sand,
            weight: { type: "density", kgPerM3: SAND_DENSITY },
            shape: { type: "box", width, height: sandDepth, depth: length },
            at: [0, MEASURE.times(-0.5, sandDepth), far],
          },
        },
        sites: {
          board: {
            at: [0, 0, near],
            surface: { type: "rectangle", width: boardLength, depth: boardWidth },
          },
          sand: {
            at: [0, 0, far],
            surface: { type: "rectangle", width, depth: length },
          },
        },
      },
    },
    rig: {
      materials: [{ id: "sand", ...SAND, ...(pressed !== undefined ? { pressed } : {}) }],
    },
  });
}

/** Loose sand takes the whole of a fall. Its friction under a shoe is estimated. */
const SAND = { friction: 0.6, restitution: 0 } as const;
