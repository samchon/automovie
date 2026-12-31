import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { STARTING_BLOCK_MODELS } from "../track-apparatus/STARTING_BLOCK_MODELS";
import { STARTING_BLOCK_REFERENCE } from "../track-apparatus/STARTING_BLOCK_REFERENCE";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/** What the maker builds the rail and the plates of. */
const MATTER = { "PBS-01": "steel", "PBS15-02-W": "aluminium" } as const;

/**
 * A rail back from the origin, pinned to the track, and on it two clamps that slide.
 *
 * Each holds a covered plate at its side, which leans back with its face forward and up.
 *
 * @reference [World Athletics Competition and Technical Rules (2020)](https://athletics.lv/file/download/61151):
 *   Technical Rule 15.2, two sloped foot plates on a rigid frame adjustable
 *   forward and backward and held by clamps, with a cover for spikes and pins.
 */
export function declareStartingBlockPart(
  input: AutoMovieArchetypeStartingBlock.IPartParams = {},
): IAutoMoviePartAssembly {
  const { model = "PBS-01", frontFoot = "right", spikes: stated = 5 } = input;
  const spikes = { dimension: "{spike.count}" };
  const {
    rail,
    railLength,
    plateWidth,
    plateHeight,
    setback = 0.1,
    spacing = 0.25,
    angle = 25,
    rearAngle = angle,
    railHeight = MEASURE.times(0.5, rail),
    plateThickness = 0.02,
    coverThickness,
    clampLength,
    clampHeight,
    spikeLength,
    spikeDiameter,
    massKg = STARTING_BLOCK_MODELS[model].mass,
  } = { ...STARTING_BLOCK_MODELS[model], ...STARTING_BLOCK_REFERENCE, ...input };
  const colors = { ...TRACK_COLORS.startingBlock, ...input.colors };
  const metal = { material: MATTER[model], weight: { type: "allocated" } } as const;
  const dress = (piece: string) => dressOf(TRACK_DRESSES.startingBlock, piece);
  const solids: Record<string, IStandingBodies.Solid> = {
    rail: {
      ...metal,
      color: colors.rail,
      shape: { type: "box", width: rail, height: railHeight, depth: railLength },
      at: [0, MEASURE.times(0.5, railHeight), MEASURE.times(-0.5, railLength)],
      drawing: dress("rail"),
    },
  };
  const bodies: Record<string, IStandingBodies.IBody> = {
    block: {
      solids,
      solidGroups: [{
        index: "spike",
        count: { name: "spikes", value: stated, least: 0, reason: "The rail can lack spikes." },
        solids: {
          "spike{spike}": {
            ...metal,
            color: colors.fitting,
            shape: roundRod(spikeLength, MEASURE.times(0.5, spikeDiameter)),
            at: [0, 0, MEASURE.times(MEASURE.over(MEASURE.less(-0.5, { dimension: "{spike}" }), spikes), railLength)],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            drawing: dress("spike"),
          },
        },
      }],
    },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  // Half of the free rail between the clamps belongs to each.
  const between: Measure = MEASURE.times(0.5, MEASURE.less(spacing, clampLength));
  const behind: Measure = MEASURE.plus(setback, spacing);
  const deep: Measure = MEASURE.plus(plateThickness, coverThickness);
  // The runner faces `+Z`, so the left foot is the one toward `+X`.
  const ahead: 1 | -1 = frontFoot === "left" ? 1 : -1;
  for (const { name, side, back, lean, range } of [
    {
      name: "front", side: ahead, back: setback, lean: angle,
      range: [MEASURE.times(-1, between), setback] as const,
    },
    {
      name: "rear", side: -ahead, back: behind, lean: rearAngle,
      range: [MEASURE.less(MEASURE.plus(behind, clampLength), railLength), between] as const,
    },
  ]) {
    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), MEASURE.plus(rail, plateWidth));
    const turn = turnedFrame("x", MEASURE.times(-1, lean));
    // Its back edge lies at the top of the rail and the foot of its face the setting back.
    const edge: IStandingBodies.Point = [
      x, railHeight, MEASURE.less(MEASURE.times(-1, back), { dimension: `${name}Offset` }),
    ];
    const half: Measure = MEASURE.times(0.5, plateHeight);
    const clampAt: IStandingBodies.Point = [
      0,
      MEASURE.plus(railHeight, MEASURE.times(0.5, clampHeight)),
      MEASURE.less(MEASURE.times(-0.5, clampLength), back),
    ];
    bodies[`${name}Clamp`] = {
      solids: {
        clamp: {
          ...metal,
          color: colors.fitting,
          shape: { type: "box", width: rail, height: clampHeight, depth: clampLength },
          at: clampAt,
          drawing: dress(`${name}Clamp`),
        },
        plate: {
          ...metal,
          color: colors.plate,
          shape: { type: "box", width: plateWidth, height: plateHeight, depth: plateThickness },
          at: edge,
          turn,
          origin: [0, MEASURE.times(-1, half), MEASURE.times(-0.5, plateThickness)],
          drawing: dress(`${name}Plate`),
        },
        cover: {
          material: "rubber",
          weight: { type: "allocated" },
          color: colors.cover,
          shape: { type: "box", width: plateWidth, height: plateHeight, depth: coverThickness },
          at: edge,
          turn,
          origin: [
            0,
            MEASURE.times(-1, half),
            MEASURE.less(MEASURE.times(-1, plateThickness), MEASURE.times(0.5, coverThickness)),
          ],
          drawing: dress(`${name}Cover`),
          sites: {
            [name]: {
              at: [0, 0, MEASURE.times(0.5, coverThickness)],
              turn: PART_FRAMES.Y_TO_POS_Z,
              surface: { type: "rectangle", width: plateWidth, depth: plateHeight },
              material: "rubber",
            },
          },
        },
      },
    };
    joints[`${name}Slide`] = {
      type: "slide",
      parent: "block",
      child: `${name}Clamp`,
      at: clampAt,
      turn: PART_FRAMES.Y_TO_POS_Z,
      range,
    };
  }
  const block = declareStandingBodies({
    base: "block", bodies, joints, totalKg: massKg,
  });
  return passedOn(block, {
    bindings: { deep, angle, rearAngle },
    draw: {
      family: "startingBlock",
      units: {
        deep: "m", angle: "degrees", rearAngle: "degrees", frontOffset: "m", rearOffset: "m",
      },
      laws: {
        frontOffset: { type: "projection", length: "deep", angle: "angle", axis: "along" },
        rearOffset: { type: "projection", length: "deep", angle: "rearAngle", axis: "along" },
      },
    },
  });
}
