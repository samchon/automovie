import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { RUNNER_SLED_MODELS } from "../sport-implements/RUNNER_SLED_MODELS";
import { RUNNER_SLED_REFERENCE } from "../sport-implements/RUNNER_SLED_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A steel-runner snow sled running forward along `+Z`, standing on its two runners at `y = 0`,
 * with a birch deck on six knees and a steering bar turning about `+Y`.
 */
export function declareRunnerSledPart(
  input: AutoMovieArchetypeRunnerSled.IPartParams = {},
): IAutoMoviePartAssembly {
  const model = RUNNER_SLED_MODELS[input.model ?? "flexibleFlyer54"];
  const {
    length = model.length,
    width = model.width,
    height = model.height,
    massKg = model.mass,
    kneeInset,
    steer,
    barDepth = 0.05,
    deckThickness = 0.02,
    inset = 0.05,
    kneeLength = 0.03,
    nose = 0.18,
    runnerWidth = 0.012,
    runnerHeight = 0.025,
    seat = 0.2,
  } = { ...RUNNER_SLED_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.runnerSled, ...input.colors };

  const run: Measure = M.less(length, nose);
  const halfLength: Measure = M.times(0.5, length);
  const halfWidth: Measure = M.times(0.5, width);
  const runnerX: Measure = M.less(halfWidth, inset);
  const deckZ: Measure = M.plus(M.times(-1, halfLength), M.times(0.5, run));
  const barZ: Measure = M.less(halfLength, M.times(0.5, barDepth));
  const deckMidY: Measure = M.less(height, M.times(0.5, deckThickness));
  const kneeHeight: Measure = M.less(height, M.plus(deckThickness, runnerHeight));
  const kneeMidY: Measure = M.plus(runnerHeight, M.times(0.5, kneeHeight));
  const reach: Measure = M.less(M.times(0.5, run), kneeInset);
  const deckFrontZ: Measure = M.plus(M.times(-1, halfLength), run);
  const barBottomY: Measure = M.less(height, deckThickness);

  const sledSolids: Record<string, IStandingBodies.Solid> = {
    deck: {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: deckThickness, depth: run },
      at: [0, deckMidY, deckZ],
      drawing: dressOf(SPORT_DRESSES.runnerSled, "deck"),
    },
  };

  for (const { side, sign } of [
    { side: "left", sign: 1 },
    { side: "right", sign: -1 },
  ] as const) {
    const rx: Measure = M.times(sign, runnerX);
    sledSolids[`${side}Runner`] = {
      material: "steel",
      color: colors.runners,
      weight: { type: "allocated" },
      shape: { type: "box", width: runnerWidth, height: runnerHeight, depth: run },
      at: [rx, M.times(0.5, runnerHeight), deckZ],
    };
    sledSolids[`${side}Curl`] = {
      material: "steel",
      color: colors.runners,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: M.times(0.5, runnerWidth),
        from: { part: null, offset: { x: rx, y: M.times(0.5, runnerHeight), z: deckFrontZ } },
        to: { part: null, offset: { x: rx, y: barBottomY, z: barZ } },
      },
    };
    for (const { at, z } of [
      { at: "Rear", z: M.less(deckZ, reach) },
      { at: "Middle", z: deckZ },
      { at: "Front", z: M.plus(deckZ, reach) },
    ] as const) {
      sledSolids[`${side}Knee${at}`] = {
        material: "steel",
        color: colors.runners,
        weight: { type: "allocated" },
        shape: { type: "box", width: runnerWidth, height: kneeHeight, depth: kneeLength },
        at: [rx, kneeMidY, z],
        drawing: dressOf(SPORT_DRESSES.runnerSled, `${side}Knee${at}`),
      };
    }
  }

  const sled = declareStandingBodies({
    base: "sled",
    bodies: {
      sled: {
        solids: sledSolids,
        sites: {
          top: {
            at: [0, height, deckZ],
            surface: { type: "rectangle", width, depth: run },
          },
          leftRail: {
            at: [halfWidth, height, M.plus(M.times(-1, halfLength), seat)],
            surface: { type: "point" },
          },
          rightRail: {
            at: [M.times(-1, halfWidth), height, M.plus(M.times(-1, halfLength), seat)],
            surface: { type: "point" },
          },
        },
      },
      steeringBar: {
        solids: {
          steeringBar: {
            material: "wood",
            color: colors.wood,
            weight: { type: "allocated" },
            shape: { type: "box", width, height: deckThickness, depth: barDepth },
            at: [0, deckMidY, barZ],
            drawing: dressOf(SPORT_DRESSES.runnerSled, "steeringBar"),
          },
        },
        sites: {
          leftFoot: {
            at: [runnerX, deckMidY, M.less(barZ, M.times(0.5, barDepth))],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "span", length: M.times(2, inset), radius: M.times(0.5, deckThickness) },
          },
          rightFoot: {
            at: [M.times(-1, runnerX), deckMidY, M.less(barZ, M.times(0.5, barDepth))],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "span", length: M.times(2, inset), radius: M.times(0.5, deckThickness) },
          },
        },
      },
    },
    joints: {
      steering: {
        type: "hinge",
        parent: "sled",
        child: "steeringBar",
        at: [0, deckMidY, barZ],
        range: [M.times(-1, steer), steer],
      },
    },
    totalKg: massKg,
  });
  return {
    ...sled,
    bends: ["left", "right"].map((side) => ({
      form: "free",
      part: `sled/${side}Runner`,
      bend: {
        id: `${side}RunnerBend`,
        about: { x: 0, y: -1, z: 0 },
        turn: steer,
        longest: M.times(0.25, run),
        halvings: 2,
        held: "first",
        form: [{ at: 0, bend: 0 }, { at: 1, bend: 1 }],
        by: { coordinate: { of: "steering" }, full: steer },
        carries: [`sled/${side}Curl`],
      },
    })),
  };
}
