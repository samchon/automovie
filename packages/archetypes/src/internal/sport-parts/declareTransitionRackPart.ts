import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { TRANSITION_RACK_REFERENCE } from "../sport-implements/TRANSITION_RACK_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * One bay of a triathlon transition rack: a horizontal bar along `X` on two A-frame ends
 * standing on `y = 0`, exposing `bar` on top of the bar.
 */
export function declareTransitionRackPart(
  input: AutoMovieArchetypeTransitionRack.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: Measure = input.length ?? 1.5;
  const height: Measure = input.height ?? 0.8;
  const barDiameter: Measure = input.barDiameter ?? 0.05;
  const legDiameter: Measure = input.legDiameter ?? barDiameter;
  const spread: Measure = input.spread ?? TRANSITION_RACK_REFERENCE.spread;
  const massKg: Measure = input.massKg ?? 15;
  const colors = { ...SPORT_COLORS.transitionRack, ...input.colors };

  const barR: Measure = MEASURE.times(0.5, barDiameter);
  const legR: Measure = MEASURE.times(0.5, legDiameter);
  const axisY: Measure = MEASURE.less(height, barR);
  const halfLen: Measure = MEASURE.times(0.5, length);
  // Foot z offset where leg ray stops at y = legR: spread * (axisY - legR) / axisY.
  const footSpread: Measure = MEASURE.times(spread, MEASURE.over(MEASURE.less(axisY, legR), axisY));

  const solids: Record<string, IStandingBodies.Solid> = {
    bar: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: MEASURE.times(-1, halfLen), outer: barR },
          { y: halfLen, outer: barR },
        ],
      },
      at: [0, axisY, 0],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dressOf(SPORT_DRESSES.transitionRack, "bar"),
    },
  };

  for (const { end, xSign } of [
    { end: "left", xSign: -1 },
    { end: "right", xSign: 1 },
  ] as const) {
    const x: Measure = MEASURE.times(xSign, halfLen);
    for (const { way, zSign } of [
      { way: "front", zSign: 1 },
      { way: "back", zSign: -1 },
    ] as const) {
      solids[`${end}_${way}`] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        shape: {
          type: "strut",
          radius: legR,
          round: true,
          from: { part: null, offset: { x, y: legR, z: MEASURE.times(zSign, footSpread) } },
          to: { part: null, offset: { x, y: axisY, z: 0 } },
        },
      };
    }
  }

  return declareStandingBodies({
    base: "rack",
    bodies: {
      rack: {
        solids,
        sites: {
          bar: {
            at: [0, height, 0],
            surface: { type: "rectangle", width: length, depth: barDiameter },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
