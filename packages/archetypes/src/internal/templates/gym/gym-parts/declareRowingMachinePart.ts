import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../../../templates/gym/AutoMovieArchetypeRowingMachine";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { roundRod } from "../part-templates/roundRod";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";

import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { ROWING_MACHINE_LEGS } from "../training-apparatus/ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_REFERENCE } from "../training-apparatus/ROWING_MACHINE_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";
import { specimenPart } from "./specimenPart";

type Measure = IStandingBodies.Measure;

/**
 * A rowing machine (ergometer) running along `Z` centred over the origin with its flywheel
 * housing toward `+Z`, sliding seat, tilted foot stretchers, optional turning fan, and handle
 * drawn back on a chain.
 */
export function declareRowingMachinePart(
  input: AutoMovieArchetypeRowingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.legs === "specimen")
    return specimenPart<"seatHeight" | "massKg">(
      "rowingMachine", { seatHeight: "m", massKg: "kg" }, input,
      (size) => build(input, size("seatHeight"), size("massKg")),
    );
  const legsKey = input.legs ?? "standard";
  const legSpec = ROWING_MACHINE_LEGS[legsKey];
  return build(input, input.seatHeight ?? legSpec.seatHeight, input.massKg ?? legSpec.mass);
}

function build(
  input: AutoMovieArchetypeRowingMachine.IPartParams,
  seatHeight: Measure,
  massKg: Measure,
): IAutoMoviePartAssembly {
  const {
    length = ROWING_MACHINE_REFERENCE.length,
    width = ROWING_MACHINE_REFERENCE.width,
    chain = ROWING_MACHINE_REFERENCE.chain,
    handleWidth = 0.5,
    rail = 0.08,
    seatWidth = 0.3,
    seatDepth = 0.25,
    seatThickness = 0.05,
    reach = 0.9,
    plateWidth = 0.12,
    plateHeight = 0.28,
    plateThickness = 0.02,
    tilt = 40,
    grip = 0.032,
    footDepth = 0.06,
    caseWidth = 0.3,
    caseHeight = 0.5,
    caseDepth = 0.46,
    handleRise = 0.35,
    handleInset = 0.48,
    plateInset = 0.55,
    plateGap = 0.04,
    seatTravel = 0.8,
    handleTravel = 1.1,
    fan,
  } = input;
  const colors = { ...TRAINING_COLORS.rowingMachine, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.rowingMachine, piece);

  const railTopY: Measure = MEASURE.less(seatHeight, seatThickness);
  const railBottomY: Measure = MEASURE.less(railTopY, rail);
  const halfLen: Measure = MEASURE.times(0.5, length);
  const halfHandleW: Measure = MEASURE.times(0.5, handleWidth);
  const gripRadius: Measure = MEASURE.times(0.5, grip);
  const handleY: Measure = MEASURE.plus(railTopY, handleRise);
  const handleZ: Measure = MEASURE.less(halfLen, handleInset);
  const seatFrontZ: Measure = MEASURE.less(halfLen, reach);
  const seatCenterZ: Measure = MEASURE.less(seatFrontZ, MEASURE.times(0.5, seatDepth));
  const chainRadius: Measure = MEASURE.times(0.5, chain);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    rail: {
      material: "steel",
      color: colors.rail,
      weight: { type: "allocated" },
      shape: { type: "box", width: rail, height: rail, depth: length },
      at: [0, MEASURE.less(railTopY, MEASURE.times(0.5, rail)), 0],
      drawing: dress("rail"),
    },
    frontFoot: {
      material: "steel",
      color: colors.rail,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: railBottomY, depth: footDepth },
      at: [0, MEASURE.times(0.5, railBottomY), MEASURE.less(halfLen, MEASURE.times(0.5, footDepth))],
      drawing: dress("frontFoot"),
    },
    rearFoot: {
      material: "steel",
      color: colors.rail,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: railBottomY, depth: footDepth },
      at: [0, MEASURE.times(0.5, railBottomY), MEASURE.plus(MEASURE.times(-1, halfLen), MEASURE.times(0.5, footDepth))],
      drawing: dress("rearFoot"),
    },
  };

  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};

  if (fan === undefined) {
    frameSolids["flywheel"] = {
      material: "composite",
      color: colors.housing,
      weight: { type: "allocated" },
      shape: { type: "box", width: caseWidth, height: caseHeight, depth: caseDepth },
      at: [
        0,
        MEASURE.plus(railTopY, MEASURE.times(0.5, caseHeight)),
        MEASURE.less(halfLen, MEASURE.times(0.5, caseDepth)),
      ],
      drawing: dress("flywheel"),
    };
  } else {
    const fanRadius: Measure = MEASURE.times(0.5, fan.diameter);
    const fanOpening: Measure =
      fan.opening ?? MEASURE.times(0.5, MEASURE.plus(fan.diameter, MEASURE.least(caseDepth, caseHeight)));
    const openingR: Measure = MEASURE.times(0.5, fanOpening);
    const stayRadius: Measure = fan.stay ?? MEASURE.times(0.125, MEASURE.less(caseWidth, fan.thickness));
    const beside: Measure = MEASURE.times(0.5, MEASURE.less(caseWidth, fan.thickness));
    const stayAt: Measure = MEASURE.plus(MEASURE.times(0.5, fan.thickness), MEASURE.times(0.5, beside));
    const axleY: Measure = MEASURE.plus(railTopY, MEASURE.times(0.5, caseHeight));
    const axleZ: Measure = MEASURE.less(halfLen, MEASURE.times(0.5, caseDepth));

    frameSolids["flywheel"] = {
      material: "composite",
      color: colors.housing,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        depth: caseWidth,
        outer: [
          { x: 0, y: 0 },
          { x: caseDepth, y: 0 },
          { x: caseDepth, y: caseHeight },
          { x: 0, y: caseHeight },
        ],
        holes: [
          [
            {
              center: { x: MEASURE.times(0.5, caseDepth), y: MEASURE.times(0.5, caseHeight) },
              radii: { x: openingR, y: openingR },
              from: 0,
              to: 360,
            },
          ],
        ],
      },
      at: [0, railTopY, halfLen],
      turn: turnedFrame("y", 90),
      drawing: dress("flywheel"),
    };
    frameSolids["fanAxle"] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, stayAt), stayRadius),
      at: [MEASURE.times(-1, stayAt), axleY, axleZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dress("fanAxle"),
    };
    frameSolids["fanStayLeft"] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(0.5, caseHeight), stayRadius),
      at: [stayAt, railTopY, axleZ],
      drawing: dress("fanStay-left"),
    };
    frameSolids["fanStayRight"] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(0.5, caseHeight), stayRadius),
      at: [MEASURE.times(-1, stayAt), railTopY, axleZ],
      drawing: dress("fanStay-right"),
    };

    bodies["fan"] = {
      solids: {
        fan: {
          material: "composite",
          color: colors.fan,
          weight: { type: "allocated" },
          shape: roundRod(fan.thickness, fanRadius),
          at: [MEASURE.times(-0.5, fan.thickness), axleY, axleZ],
          turn: PART_FRAMES.Y_TO_POS_X,
          drawing: dress("fan"),
        },
      },
    };
    joints["fan"] = {
      type: "hinge",
      parent: "frame",
      child: "fan",
      at: [0, axleY, axleZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: "endless",
    };
  }

  // Tilted foot stretcher plates
  const plateBaseZ: Measure = MEASURE.less(halfLen, plateInset);
  const halfPlateH: Measure = MEASURE.times(0.5, plateHeight);
  const halfPlateT: Measure = MEASURE.times(0.5, plateThickness);
  const plateTurn = turnedFrame("x", tilt);

  for (const [name, side] of [["leftFoot", 1], ["rightFoot", -1]] as const) {
    const px: Measure = MEASURE.times(side, MEASURE.plus(MEASURE.times(0.5, plateGap), MEASURE.times(0.5, plateWidth)));
    frameSolids[`${name}Plate`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: { type: "box", width: plateWidth, height: plateHeight, depth: plateThickness },
      at: [px, railTopY, plateBaseZ],
      origin: [0, MEASURE.times(-1, halfPlateH), 0],
      turn: plateTurn,
      drawing: dress(`${name}Plate`),
      sites: {
        [name]: {
          at: [0, 0, MEASURE.times(-1, halfPlateT)],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          surface: { type: "rectangle", width: plateWidth, depth: plateHeight },
        },
      },
    };
  }

  bodies["seat"] = {
    solids: {
      seat: {
        material: "composite",
        color: colors.seat,
        weight: { type: "allocated" },
        shape: { type: "box", width: seatWidth, height: seatThickness, depth: seatDepth },
        at: [0, MEASURE.plus(railTopY, MEASURE.times(0.5, seatThickness)), seatCenterZ],
        drawing: dress("seat"),
      },
    },
    sites: {
      seat: {
        at: [0, seatHeight, seatFrontZ],
        surface: { type: "rectangle", width: seatWidth, depth: seatDepth },
      },
    },
  };
  joints["seatTravel"] = {
    type: "slide",
    parent: "frame",
    child: "seat",
    at: [0, seatHeight, seatFrontZ],
    turn: PART_FRAMES.Y_TO_NEG_Z,
    range: [0, seatTravel],
  };

  bodies["handle"] = {
    solids: {
      handle: {
        material: "composite",
        color: colors.handle,
        weight: { type: "allocated" },
        shape: roundRod(handleWidth, gripRadius),
        at: [MEASURE.times(-1, halfHandleW), handleY, handleZ],
        turn: PART_FRAMES.Y_TO_POS_X,
        drawing: dress("handle"),
      },
    },
    sites: {
      handle: {
        at: [0, handleY, handleZ],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        surface: { type: "span", length: handleWidth, radius: gripRadius },
        holds: { turnX: { type: "open" } },
      },
      leftGrip: {
        at: [MEASURE.times(0.25, handleWidth), handleY, handleZ],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        surface: { type: "span", length: halfHandleW, radius: gripRadius },
        holds: { turnX: { type: "open" } },
      },
      rightGrip: {
        at: [MEASURE.times(-0.25, handleWidth), handleY, handleZ],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        surface: { type: "span", length: halfHandleW, radius: gripRadius },
        holds: { turnX: { type: "open" } },
      },
    },
  };
  joints["handleTravel"] = {
    type: "slide",
    parent: "frame",
    child: "handle",
    at: [0, handleY, handleZ],
    turn: PART_FRAMES.Y_TO_NEG_Z,
    range: [0, handleTravel],
  };

  const chainOutletY: Measure = MEASURE.plus(railTopY, MEASURE.least(handleRise, caseHeight));
  const chainOutletZ: Measure = MEASURE.less(halfLen, caseDepth);

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: { solids: frameSolids },
      ...bodies,
    },
    joints,
    lines: {
      chain: {
        material: "steel",
        color: colors.chain,
        radius: chainRadius,
        density: 1,
        from: { on: "handle", at: [0, handleY, handleZ] },
        to: { on: "frame", at: [0, chainOutletY, chainOutletZ] },
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftGrip", "rightGrip"],
          ["leftFoot", "rightFoot"],
        ]),
      ],
    },
  });
}
