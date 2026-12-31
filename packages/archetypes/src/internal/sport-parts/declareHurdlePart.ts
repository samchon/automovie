import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { HURDLE_BANDS } from "../track-apparatus/HURDLE_BANDS";
import { HURDLE_REFERENCE } from "../track-apparatus/HURDLE_REFERENCE";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * Where an official sets the counterweights of each race, metres before the top bar, estimated.
 *
 * With the other sizes stated here the weight of about 3.8 kg at the middle of the top edge
 * then tilts the hurdle, within the 3.6 to 4 kg that the rule asks for.
 */
const SETBACK: Readonly<Record<AutoMovieArchetypeHurdle.Kind, number>> = {
  men110: 0.5,
  women100: 0.38,
  men400: 0.42,
  women400: 0.34,
};

/**
 * Two feet that reach toward the runner at `-Z`, an upright at the far end of each, a top bar
 * and a cross bar between them and a counterweight that slides on each foot.
 *
 * @reference [World Athletics Competition and Technical Rules (2020)](https://athletics.lv/file/download/61151):
 *   Technical Rules 22.1 and 22.2, feet on the approach side, uprights at the extreme end of
 *   each base and adjustable counterweights.
 */
export function declareHurdlePart(
  input: AutoMovieArchetypeHurdle.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "men110" } = input;
  const race = HURDLE_BANDS[kind];
  const {
    height = MEASURE.times(0.5, MEASURE.plus(race.height.minimum, race.height.maximum)),
    width = bandMiddle(race.width),
    footLength = 0.6,
    postThickness = 0.03,
    barHeight,
    barDepth = 0.02,
    barEdge,
    railHeight,
    weightKg = HURDLE_REFERENCE.weight,
    weightLength,
    weightHeight,
    weightSetback,
    barKg = 0.35,
    massKg = 10,
  } = { ...HURDLE_REFERENCE, weightSetback: SETBACK[kind], ...input };
  const colors = { ...TRACK_COLORS.hurdle, ...input.colors };
  const thin: Measure = MEASURE.times(0.5, postThickness);
  const across: Measure = MEASURE.times(0.5, MEASURE.less(width, postThickness));
  const deep: Measure = MEASURE.times(0.5, barDepth);
  const tall: Measure = MEASURE.times(0.5, barHeight);
  const middle: Measure = MEASURE.less(height, tall);
  const dress = (piece: string) => dressOf(TRACK_DRESSES.hurdle, piece);
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const solids: Record<string, IStandingBodies.Solid> = {
    // Its outline lies across the bar, the two top edges cut round.
    bar: {
      shape: {
        type: "extrusion",
        outer: [
          { x: MEASURE.times(-1, deep), y: MEASURE.times(-1, tall) },
          { x: deep, y: MEASURE.times(-1, tall) },
          { x: deep, y: MEASURE.less(tall, barEdge) },
          { x: MEASURE.less(deep, barEdge), y: tall },
          { x: MEASURE.less(barEdge, deep), y: tall },
          { x: MEASURE.times(-1, deep), y: MEASURE.less(tall, barEdge) },
        ],
        depth: width,
      },
      at: [0, middle, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      material: "plastic",
      color: colors.bar,
      weight: { type: "measured", kg: barKg },
      drawing: dress("bar"),
    },
    crossRail: {
      ...steel,
      color: colors.upright,
      shape: roundRod(MEASURE.less(width, MEASURE.times(2, postThickness)), thin),
      at: [MEASURE.less(postThickness, MEASURE.times(0.5, width)), railHeight, 0],
      turn: PART_FRAMES.Y_TO_POS_X_ROLL,
      drawing: dress("crossRail"),
    },
  };
  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const x: Measure = MEASURE.times(side, across);
    solids[`${name}Foot`] = {
      ...steel,
      color: colors.foot,
      shape: { type: "box", width: postThickness, height: postThickness, depth: footLength },
      at: [x, thin, MEASURE.less(thin, MEASURE.times(0.5, footLength))],
      drawing: dress(`${name}Foot`),
    };
    solids[`${name}Upright`] = {
      ...steel,
      color: colors.upright,
      shape: roundRod(MEASURE.less(MEASURE.less(height, barHeight), postThickness), thin),
      at: [x, postThickness, 0],
      drawing: dress(`${name}Upright`),
    };
    const at: IStandingBodies.Point = [x, postThickness, MEASURE.times(-1, weightSetback)];
    bodies[`${name}Counterweight`] = {
      solids: {
        weight: {
          material: "steel",
          color: colors.weight,
          weight: { type: "measured", kg: weightKg },
          shape: { type: "box", width: postThickness, height: weightHeight, depth: weightLength },
          at: [x, MEASURE.plus(postThickness, MEASURE.times(0.5, weightHeight)), at[2]],
          drawing: dress(`${name}Weight`),
        },
      },
    };
    // Between its upright and the runner's end of its foot.
    joints[`${name}Weight`] = {
      type: "slide",
      parent: "hurdle",
      child: `${name}Counterweight`,
      at,
      turn: PART_FRAMES.Y_TO_NEG_Z,
      range: [
        MEASURE.less(MEASURE.times(0.5, MEASURE.plus(weightLength, postThickness)), weightSetback),
        MEASURE.less(MEASURE.less(footLength, thin), MEASURE.plus(weightSetback, MEASURE.times(0.5, weightLength))),
      ],
    };
  }
  return declareStandingBodies({
    base: "hurdle",
    bodies: {
      hurdle: {
        solids,
        sites: {
          top: {
            at: [0, height, MEASURE.less(barEdge, deep)],
            turn: PART_FRAMES.TURN_180_Y,
            surface: { type: "span", length: width },
          },
          bar: {
            at: [0, middle, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "span", length: width, radius: deep },
          },
        },
      },
      ...bodies,
    },
    joints,
    totalKg: massKg,
    rig: { symmetries: [declareMirrorSymmetry([["leftWeight", "rightWeight"]])] },
  });
}
