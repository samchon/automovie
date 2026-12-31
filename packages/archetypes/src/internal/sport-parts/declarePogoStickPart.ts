import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { POGO_STICK_COLORS } from "../pogo-stick/POGO_STICK_COLORS";
import { POGO_STICK_DRESS } from "../pogo-stick/POGO_STICK_DRESS";
import { POGO_STICK_REFERENCE } from "../pogo-stick/POGO_STICK_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A pogo stick whose origin is the spring attachment, with footrests, crossbar, and a sliding
 * shaft and rubber foot (`tip` slide along `+Y`).
 */
export function declarePogoStickPart(
  input: AutoMovieArchetypePogoStick.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    leg,
    compression,
    stemLength,
    barrelDiameter,
    shaftDiameter,
    footHeight,
    footDiameter,
    handleWidth,
    handleDiameter,
    pedalLength,
    pedalDepth,
    pedalThickness,
    boreDiameter = MEASURE.times(1.1, input.shaftDiameter ?? POGO_STICK_REFERENCE.shaftDiameter),
    gripLength = MEASURE.times(0.275, input.handleWidth ?? POGO_STICK_REFERENCE.handleWidth),
    massKg = POGO_STICK_REFERENCE.mass,
  } = { ...POGO_STICK_REFERENCE, ...input };
  const colors = { ...POGO_STICK_COLORS, ...input.colors };

  const barrelR: Measure = MEASURE.times(0.5, barrelDiameter);
  const boreR: Measure = MEASURE.times(0.5, boreDiameter);
  const shaftR: Measure = MEASURE.times(0.5, shaftDiameter);
  const footR: Measure = MEASURE.times(0.5, footDiameter);
  const handleR: Measure = MEASURE.times(0.5, handleDiameter);
  const reach: Measure = MEASURE.less(leg, footHeight);
  const barrelLen: Measure = MEASURE.less(reach, compression);
  const bottom: Measure = MEASURE.times(-1, barrelLen);
  const ground: Measure = MEASURE.times(-1, leg);
  const shaftBottom: Measure = MEASURE.times(-1, reach);
  const shaftTop: Measure = MEASURE.times(-1, compression);
  const pedalX: Measure = MEASURE.plus(barrelR, MEASURE.times(0.5, pedalLength));
  const pedalMidY: Measure = MEASURE.plus(bottom, MEASURE.times(0.5, pedalThickness));
  const pedalTopY: Measure = MEASURE.plus(bottom, pedalThickness);
  const gripX: Measure = MEASURE.times(0.5, MEASURE.less(handleWidth, gripLength));

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: {
          barrel: {
            material: "steel",
            color: colors.barrel,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: barrelR, inner: boreR },
                { y: barrelLen, outer: barrelR, inner: boreR },
              ],
            },
            at: [0, bottom, 0],
            drawing: dressOf(POGO_STICK_DRESS, "barrel"),
          },
          stem: {
            material: "steel",
            color: colors.barrel,
            weight: { type: "allocated" },
            shape: roundRod(stemLength, barrelR),
            drawing: dressOf(POGO_STICK_DRESS, "stem"),
          },
          handle: {
            material: "rubber",
            color: colors.grips,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: MEASURE.times(-0.5, handleWidth), outer: handleR },
                { y: MEASURE.times(0.5, handleWidth), outer: handleR },
              ],
            },
            at: [0, stemLength, 0],
            turn: PART_FRAMES.Y_TO_POS_X,
            drawing: dressOf(POGO_STICK_DRESS, "handle"),
          },
          leftPedal: {
            material: "rubber",
            color: colors.grips,
            weight: { type: "allocated" },
            shape: { type: "box", width: pedalLength, height: pedalThickness, depth: pedalDepth },
            at: [pedalX, pedalMidY, 0],
            drawing: dressOf(POGO_STICK_DRESS, "leftPedal"),
          },
          rightPedal: {
            material: "rubber",
            color: colors.grips,
            weight: { type: "allocated" },
            shape: { type: "box", width: pedalLength, height: pedalThickness, depth: pedalDepth },
            at: [MEASURE.times(-1, pedalX), pedalMidY, 0],
            drawing: dressOf(POGO_STICK_DRESS, "rightPedal"),
          },
        },
        sites: {
          leftGrip: {
            at: [gripX, stemLength, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "span", length: gripLength, radius: handleR },
            holds: { turnX: { type: "open" } },
          },
          rightGrip: {
            at: [MEASURE.times(-1, gripX), stemLength, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "span", length: gripLength, radius: handleR },
            holds: { turnX: { type: "open" } },
          },
          leftPedal: {
            at: [pedalX, pedalTopY, 0],
            surface: { type: "rectangle", width: pedalLength, depth: pedalDepth },
          },
          rightPedal: {
            at: [MEASURE.times(-1, pedalX), pedalTopY, 0],
            surface: { type: "rectangle", width: pedalLength, depth: pedalDepth },
          },
        },
      },
      plunger: {
        solids: {
          shaft: {
            material: "steel",
            color: colors.shaft,
            weight: { type: "allocated" },
            shape: roundRod(MEASURE.less(shaftTop, shaftBottom), shaftR),
            at: [0, shaftBottom, 0],
            drawing: dressOf(POGO_STICK_DRESS, "shaft"),
          },
          foot: {
            material: "rubber",
            color: colors.foot,
            weight: { type: "allocated" },
            shape: roundRod(footHeight, footR),
            at: [0, ground, 0],
            drawing: dressOf(POGO_STICK_DRESS, "foot"),
          },
        },
        sites: {
          foot: {
            at: [0, ground, 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "round", radius: footR },
          },
        },
      },
    },
    joints: {
      tip: {
        type: "slide",
        parent: "frame",
        child: "plunger",
        at: [0, ground, 0],
        turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
        range: [0, compression],
      },
    },
    totalKg: massKg,
  });
}
