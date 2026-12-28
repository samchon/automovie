import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { ROWING_MACHINE_LEGS } from "../training-apparatus/ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_REFERENCE } from "../training-apparatus/ROWING_MACHINE_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A rowing machine (ergometer) running along `Z` centred over the origin with its flywheel
 * housing toward `+Z`, sliding seat, tilted foot stretchers, optional turning fan, and handle
 * drawn back on a chain web.
 */
export function declareRowingMachinePart(
  input: AutoMovieArchetypeRowingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const legsKey: AutoMovieArchetypeRowingMachine.Legs =
    input.legs !== undefined && input.legs !== "specimen" ? input.legs : "standard";
  const legSpec = ROWING_MACHINE_LEGS[legsKey];
  const {
    length = ROWING_MACHINE_REFERENCE.length,
    width = ROWING_MACHINE_REFERENCE.width,
    chain = ROWING_MACHINE_REFERENCE.chain,
    seatHeight = legSpec.seatHeight,
    massKg = legSpec.mass,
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

  const railTopY: Measure = M.less(seatHeight, seatThickness);
  const railBottomY: Measure = M.less(railTopY, rail);
  const halfLen: Measure = M.times(0.5, length);
  const halfHandleW: Measure = M.times(0.5, handleWidth);
  const gripRadius: Measure = M.times(0.5, grip);
  const handleY: Measure = M.plus(railTopY, handleRise);
  const handleZ: Measure = M.less(halfLen, handleInset);
  const seatFrontZ: Measure = M.less(halfLen, reach);
  const seatCenterZ: Measure = M.less(seatFrontZ, M.times(0.5, seatDepth));
  const chainRadius: Measure = M.times(0.5, chain);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    rail: {
      material: "steel",
      color: colors.rail,
      weight: { type: "allocated" },
      shape: { type: "box", width: rail, height: rail, depth: length },
      at: [0, M.less(railTopY, M.times(0.5, rail)), 0],
      drawing: dress("rail"),
    },
    frontFoot: {
      material: "steel",
      color: colors.rail,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: railBottomY, depth: footDepth },
      at: [0, M.times(0.5, railBottomY), M.less(halfLen, M.times(0.5, footDepth))],
      drawing: dress("frontFoot"),
    },
    rearFoot: {
      material: "steel",
      color: colors.rail,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: railBottomY, depth: footDepth },
      at: [0, M.times(0.5, railBottomY), M.plus(M.times(-1, halfLen), M.times(0.5, footDepth))],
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
        M.plus(railTopY, M.times(0.5, caseHeight)),
        M.less(halfLen, M.times(0.5, caseDepth)),
      ],
      drawing: dress("flywheel"),
    };
  } else {
    const fanRadius: Measure = M.times(0.5, fan.diameter);
    const fanOpening: Measure =
      fan.opening ?? M.times(0.5, M.plus(fan.diameter, M.least(caseDepth, caseHeight)));
    const openingR: Measure = M.times(0.5, fanOpening);
    const stayRadius: Measure = fan.stay ?? M.times(0.125, M.less(caseWidth, fan.thickness));
    const beside: Measure = M.times(0.5, M.less(caseWidth, fan.thickness));
    const stayAt: Measure = M.plus(M.times(0.5, fan.thickness), M.times(0.5, beside));
    const axleY: Measure = M.plus(railTopY, M.times(0.5, caseHeight));
    const axleZ: Measure = M.less(halfLen, M.times(0.5, caseDepth));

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
              center: { x: M.times(0.5, caseDepth), y: M.times(0.5, caseHeight) },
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
      ...strutBetween([M.times(-1, stayAt), axleY, axleZ], [stayAt, axleY, axleZ], stayRadius),
      drawing: dress("fanAxle"),
    };
    frameSolids["fanStayLeft"] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      ...strutBetween([stayAt, railTopY, axleZ], [stayAt, axleY, axleZ], stayRadius),
      drawing: dress("fanStay-left"),
    };
    frameSolids["fanStayRight"] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      ...strutBetween(
        [M.times(-1, stayAt), railTopY, axleZ],
        [M.times(-1, stayAt), axleY, axleZ],
        stayRadius,
      ),
      drawing: dress("fanStay-right"),
    };

    bodies["fan"] = {
      solids: {
        fan: {
          material: "composite",
          color: colors.fan,
          weight: { type: "allocated" },
          ...strutBetween(
            [M.times(-0.5, fan.thickness), axleY, axleZ],
            [M.times(0.5, fan.thickness), axleY, axleZ],
            fanRadius,
          ),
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
      range: [-180, 180],
    };
  }

  // Tilted foot stretcher plates
  const plateBaseZ: Measure = M.less(halfLen, plateInset);
  const sinTilt: Measure = M.sine(tilt);
  const cosTilt: Measure = M.cosine(tilt);
  const halfPlateH: Measure = M.times(0.5, plateHeight);
  const halfPlateT: Measure = M.times(0.5, plateThickness);
  const plateCenterY: Measure = M.plus(railTopY, M.times(halfPlateH, cosTilt));
  const plateCenterZ: Measure = M.plus(plateBaseZ, M.times(halfPlateH, sinTilt));
  const plateFaceY: Measure = M.plus(plateCenterY, M.times(halfPlateT, sinTilt));
  const plateFaceZ: Measure = M.less(plateCenterZ, M.times(halfPlateT, cosTilt));
  const plateTurn = turnedFrame("x", tilt);
  const plateSiteTurn = turnedFrame("x", M.less(tilt, 90));

  const frameSites: Record<string, IStandingBodies.ISite> = {};
  for (const [name, side] of [["leftFoot", 1], ["rightFoot", -1]] as const) {
    const px: Measure = M.times(side, M.plus(M.times(0.5, plateGap), M.times(0.5, plateWidth)));
    frameSolids[`${name}Plate`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: { type: "box", width: plateWidth, height: plateHeight, depth: plateThickness },
      at: [px, plateCenterY, plateCenterZ],
      turn: plateTurn,
      drawing: dress(`${name}Plate`),
    };
    frameSites[name] = {
      at: [px, plateFaceY, plateFaceZ],
      turn: plateSiteTurn,
      surface: { type: "rectangle", width: plateWidth, depth: plateHeight },
    };
  }

  bodies["seat"] = {
    solids: {
      seat: {
        material: "composite",
        color: colors.seat,
        weight: { type: "allocated" },
        shape: { type: "box", width: seatWidth, height: seatThickness, depth: seatDepth },
        at: [0, M.plus(railTopY, M.times(0.5, seatThickness)), seatCenterZ],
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
        ...strutBetween(
          [M.times(-1, halfHandleW), handleY, handleZ],
          [halfHandleW, handleY, handleZ],
          gripRadius,
        ),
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
        at: [M.times(0.25, handleWidth), handleY, handleZ],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        surface: { type: "span", length: halfHandleW, radius: gripRadius },
        holds: { turnX: { type: "open" } },
      },
      rightGrip: {
        at: [M.times(-0.25, handleWidth), handleY, handleZ],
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

  const chainOutletY: Measure = M.plus(railTopY, M.least(handleRise, caseHeight));
  const chainOutletZ: Measure = M.less(halfLen, caseDepth);

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: { solids: frameSolids, sites: frameSites },
      ...bodies,
    },
    joints,
    webs: {
      chain: {
        material: "steel",
        color: colors.chain,
        lines: [
          [
            { on: "handle", at: [M.times(-1, chainRadius), handleY, handleZ] },
            { on: "frame", at: [M.times(-1, chainRadius), chainOutletY, chainOutletZ] },
          ],
          [
            { on: "handle", at: [chainRadius, handleY, handleZ] },
            { on: "frame", at: [chainRadius, chainOutletY, chainOutletZ] },
          ],
        ],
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
