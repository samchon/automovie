import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { roundRod } from "../part-templates/roundRod";
import { BOWLING_LANE_PINS } from "../sport-implements/BOWLING_LANE_PINS";
import { BOWLING_LANE_REFERENCE } from "../sport-implements/BOWLING_LANE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

const DEFAULT_LANE_WIDTH: number = 41.5 * AutoMovieArchetypeUnits.INCH;

/** (row, columnFromLeft) for pin1..pin10 in bowler's view (`+X` left, `+Z` down lane). */
const PIN_GRID: readonly (readonly [row: number, colOffset: number])[] = [
  [0, 0],
  [1, 0.5],
  [1, -0.5],
  [2, 1],
  [2, 0],
  [2, -1],
  [3, 1.5],
  [3, 0.5],
  [3, -0.5],
  [3, -1.5],
];

/**
 * A ten-pin bowling lane with the foul line at `z = 0`, approach along `-Z`, lane and
 * dropped gutters along `+Z`, and ten pin spots arranged in an equilateral triangle.
 */
export function declareBowlingLanePart(
  input: AutoMovieArchetypeBowlingLane.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    width = DEFAULT_LANE_WIDTH,
    spacing = BOWLING_LANE_REFERENCE.spacing,
    headpin = BOWLING_LANE_REFERENCE.headpin,
    pit = BOWLING_LANE_REFERENCE.pit,
    approach = BOWLING_LANE_REFERENCE.approach,
    foulLine = BOWLING_LANE_REFERENCE.foulLine,
    gutter = BOWLING_LANE_REFERENCE.gutter,
    gutterDrop = BOWLING_LANE_REFERENCE.gutterDrop,
    slab = BOWLING_LANE_REFERENCE.slab,
    spot = BOWLING_LANE_REFERENCE.spot,
    inlay = BOWLING_LANE_REFERENCE.inlay,
    massKg = 1000,
  } = input;
  const colors = { ...SPORT_COLORS.bowlingLane, ...input.colors };
  const dress = (piece: string) => dressOf(SPORT_DRESSES.bowlingLane, piece);

  const length: Measure = MEASURE.plus(headpin, pit);
  const across: Measure = MEASURE.plus(width, MEASURE.times(2, gutter));
  const halfSlab: Measure = MEASURE.times(0.5, slab);
  const approachDepth: Measure = MEASURE.less(approach, foulLine);
  const gutterX: Measure = MEASURE.plus(MEASURE.times(0.5, width), MEASURE.times(0.5, gutter));
  const gutterTopY: Measure = MEASURE.times(-1, gutterDrop);

  const solids: Record<string, IStandingBodies.Solid> = {
    foulLine: {
      material: "wood",
      color: colors.foulLine,
      weight: { type: "allocated" },
      shape: { type: "box", width: across, height: slab, depth: foulLine },
      at: [0, MEASURE.times(-1, halfSlab), MEASURE.times(-0.5, foulLine)],
    },
    approach: {
      material: "wood",
      color: colors.approach,
      weight: { type: "allocated" },
      shape: { type: "box", width: across, height: slab, depth: approachDepth },
      at: [0, MEASURE.times(-1, halfSlab), MEASURE.times(-1, MEASURE.plus(foulLine, MEASURE.times(0.5, approachDepth)))],
    },
    lane: {
      material: "wood",
      color: colors.lane,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: slab, depth: length },
      at: [0, MEASURE.times(-1, halfSlab), MEASURE.times(0.5, length)],
    },
    leftGutter: {
      material: "composite",
      color: colors.gutters,
      weight: { type: "allocated" },
      shape: { type: "box", width: gutter, height: slab, depth: length },
      at: [gutterX, MEASURE.less(gutterTopY, halfSlab), MEASURE.times(0.5, length)],
      drawing: dress("leftGutter"),
    },
    rightGutter: {
      material: "composite",
      color: colors.gutters,
      weight: { type: "allocated" },
      shape: { type: "box", width: gutter, height: slab, depth: length },
      at: [MEASURE.times(-1, gutterX), MEASURE.less(gutterTopY, halfSlab), MEASURE.times(0.5, length)],
      drawing: dress("rightGutter"),
    },
  };

  const sites: Record<string, IStandingBodies.ISite> = {
    approach: {
      at: [0, 0, MEASURE.times(-0.5, approach)],
      surface: { type: "rectangle", width: across, depth: approach },
    },
    lane: {
      at: [0, 0, MEASURE.times(0.5, length)],
      surface: { type: "rectangle", width, depth: length },
    },
    leftGutter: {
      at: [gutterX, gutterTopY, MEASURE.times(0.5, length)],
      surface: { type: "rectangle", width: gutter, depth: length },
    },
    rightGutter: {
      at: [MEASURE.times(-1, gutterX), gutterTopY, MEASURE.times(0.5, length)],
      surface: { type: "rectangle", width: gutter, depth: length },
    },
    foulLine: {
      at: [0, 0, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "point" },
    },
  };

  PIN_GRID.forEach(([row, col], idx) => {
    const id = BOWLING_LANE_PINS[idx]!;
    const px: Measure = MEASURE.times(col, spacing);
    const pz: Measure = MEASURE.plus(headpin, MEASURE.times(row, { dimension: "rowPitch" }));
    solids[id] = {
      material: "wood",
      color: colors.pins,
      weight: { type: "allocated" },
      shape: roundRod(inlay, spot),
      at: [px, 0, pz],
    };
    sites[id] = {
      at: [px, inlay, pz],
      surface: { type: "round", radius: spot },
    };
  });

  const lane = declareStandingBodies({
    base: "lane",
    bodies: {
      lane: { solids, sites },
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftGutter", "rightGutter"],
          ["pin2", "pin3"],
          ["pin4", "pin6"],
          ["pin7", "pin10"],
          ["pin8", "pin9"],
        ]),
      ],
    },
  });
  return passedOn(lane, {
    bindings: { pinSpacing: spacing, bearing: 30 },
    draw: {
      family: "bowlingPinTriangle",
      units: { pinSpacing: "m", bearing: "degrees", rowPitch: "m" },
      laws: {
        rowPitch: { type: "projection", length: "pinSpacing", angle: "bearing", axis: "along" },
      },
    },
  });
}
