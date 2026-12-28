import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLegPress } from "../../models/gym/AutoMovieArchetypeLegPress";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A 45-degree leg press standing on the floor: seated frame with leaned backrest and side
 * handles, two sloped rails rising toward `+Z`, and a sliding loaded footplate sled.
 */
export function declareLegPressPart(
  input: AutoMovieArchetypeLegPress.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    incline = 45,
    rail = 1.35,
    gauge = 0.5,
    low = 0.25,
    ahead = 0.05,
    start = 0.5,
    travel = 0.5,
    tube = 0.06,
    massKg = 150,
    sledMass = 45,
    carriage = 0.3,
    seat = { height: 0.35, width: 0.45, depth: 0.35, thickness: 0.07 },
    back = { length: 0.75, thickness: 0.07, lean: 45 },
    plate = { width: 0.75, height: 0.6, thickness: 0.005 },
    pegs = { length: 0.3, diameter: 0.05, rise: 0.3 },
    holds = { spacing: 0.56, height: 0.45, length: 0.12, diameter: 0.032 },
    discs,
  } = input;
  const colors = { ...STRENGTH_COLORS.legPress, ...input.colors };
  const dress = (piece: string) => dressOf(STRENGTH_DRESSES.legPress, piece);

  const halfTube: Measure = M.times(0.5, tube);
  const halfGauge: Measure = M.times(0.5, gauge);
  const halfPlateW: Measure = M.times(0.5, plate.width);
  const halfSeatD: Measure = M.times(0.5, seat.depth);
  const seatMidZ: Measure = M.times(-1, halfSeatD);
  const seatUnderY: Measure = M.less(seat.height, seat.thickness);
  const holdBarY: Measure = M.less(seatUnderY, halfTube);
  const holdRadius: Measure = M.times(0.5, holds.diameter);
  const halfHoldSpan: Measure = M.times(0.5, holds.spacing);
  const halfHoldL: Measure = M.times(0.5, holds.length);

  // Rail local basis: along = (0, sin(incline), cos(incline)), up = (0, cos(incline), -sin(incline))
  const sinInc: Measure = M.sine(incline);
  const cosInc: Measure = M.cosine(incline);
  const railPoint = (
    x: Measure,
    up: Measure,
    along: Measure,
  ): IStandingBodies.Point => [
    x,
    M.plus(low, M.times(up, cosInc), M.times(along, sinInc)),
    M.plus(ahead, M.times(along, cosInc), M.times(-1, M.times(up, sinInc))),
  ];

  // Backrest local basis: along back = (0, cos(lean), -sin(lean)), back normal = (0, sin(lean), cos(lean))
  const sinLean: Measure = M.sine(back.lean);
  const cosLean: Measure = M.cosine(back.lean);
  const halfBackL: Measure = M.times(0.5, back.length);
  const halfBackT: Measure = M.times(0.5, back.thickness);
  const backFaceCenterY: Measure = M.plus(seat.height, M.times(halfBackL, cosLean));
  const backFaceCenterZ: Measure = M.less(
    M.times(-1, seat.depth),
    M.times(halfBackL, sinLean),
  );
  const backCenterY: Measure = M.less(backFaceCenterY, M.times(halfBackT, sinLean));
  const backCenterZ: Measure = M.less(backFaceCenterZ, M.times(halfBackT, cosLean));
  const backRearY: Measure = M.less(backFaceCenterY, M.times(back.thickness, sinLean));
  const backRearZ: Measure = M.less(backFaceCenterZ, M.times(back.thickness, cosLean));

  const railTopZ: Measure = M.plus(ahead, M.times(rail, cosInc));
  const railTopY: Measure = M.plus(low, M.times(rail, sinInc));

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    seat: {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: seat.thickness, depth: seat.depth },
      at: [0, M.less(seat.height, M.times(0.5, seat.thickness)), seatMidZ],
      drawing: dress("seat"),
    },
    seatPost: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, seatMidZ], [0, seatUnderY, seatMidZ], halfTube),
      drawing: dress("seat-post"),
    },
    backPad: {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: back.length, depth: back.thickness },
      at: [0, backCenterY, backCenterZ],
      turn: turnedFrame("x", M.times(-1, back.lean)),
      drawing: dress("back-pad"),
    },
    backPost: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, backRearZ], [0, backRearY, backRearZ], halfTube),
      drawing: dress("back-post"),
    },
    spine: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, backRearZ], [0, halfTube, seatMidZ], halfTube),
      drawing: dress("spine"),
    },
    spineFront: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, seatMidZ], [0, halfTube, ahead], halfTube),
      drawing: dress("spine-front"),
    },
    crossFront: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, halfGauge), halfTube, ahead], [halfGauge, halfTube, ahead], halfTube),
      drawing: dress("cross-front"),
    },
    holdBar: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween(
        [M.times(-1, halfHoldSpan), holdBarY, seatMidZ],
        [halfHoldSpan, holdBarY, seatMidZ],
        halfTube,
      ),
      drawing: dress("hold-bar"),
    },
  };

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const gx: Measure = M.times(side, halfGauge);
    const hx: Measure = M.times(side, halfHoldSpan);
    frameSolids[`rail-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween(railPoint(gx, 0, 0), railPoint(gx, 0, rail), halfTube),
      drawing: dress(`rail-${name}`),
    };
    frameSolids[`leg-front-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([gx, 0, ahead], railPoint(gx, 0, 0), halfTube),
      drawing: dress(`leg-front-${name}`),
    };
    frameSolids[`leg-rear-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([gx, halfTube, railTopZ], [gx, railTopY, railTopZ], halfTube),
      drawing: dress(`leg-rear-${name}`),
    };
    frameSolids[`skid-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([gx, halfTube, ahead], [gx, halfTube, railTopZ], halfTube),
      drawing: dress(`skid-${name}`),
    };
    frameSolids[`hold-post-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([hx, holdBarY, seatMidZ], [hx, holds.height, seatMidZ], holdRadius),
      drawing: dress(`hold-post-${name}`),
    };
    frameSolids[`hold-${name}`] = {
      material: "rubber",
      color: colors.pads,
      weight: { type: "allocated" },
      ...strutBetween(
        [hx, holds.height, M.less(seatMidZ, halfHoldL)],
        [hx, holds.height, M.plus(seatMidZ, halfHoldL)],
        holdRadius,
      ),
      drawing: dress(`hold-${name}`),
    };
  }

  // Sled body
  const behind: Measure = M.plus(start, plate.thickness);
  const pegRadius: Measure = M.times(0.5, pegs.diameter);
  const pegSpan: Measure = M.plus(halfPlateW, pegs.length);
  const pegUp: Measure = M.plus(halfTube, pegs.rise);
  const pegAlong: Measure = M.plus(behind, pegRadius);
  const plateUp: Measure = M.plus(halfTube, M.times(0.5, plate.height));
  const plateAlong: Measure = M.plus(start, M.times(0.5, plate.thickness));
  const plateTurn = turnedFrame("x", M.times(-1, incline));

  const sledSolids: Record<string, IStandingBodies.Solid> = {
    footPlate: {
      material: "steel",
      color: colors.footPlate,
      weight: { type: "measured", kg: M.times(0.5, sledMass) },
      shape: { type: "box", width: plate.width, height: plate.height, depth: plate.thickness },
      at: railPoint(0, plateUp, plateAlong),
      turn: plateTurn,
      drawing: dress("foot-plate"),
    },
    runnerLeft: {
      material: "steel",
      color: colors.frame,
      weight: { type: "measured", kg: M.times(0.2, sledMass) },
      ...strutBetween(
        railPoint(halfGauge, tube, behind),
        railPoint(halfGauge, tube, M.plus(start, carriage)),
        halfTube,
      ),
      drawing: dress("runner-left"),
    },
    runnerRight: {
      material: "steel",
      color: colors.frame,
      weight: { type: "measured", kg: M.times(0.2, sledMass) },
      ...strutBetween(
        railPoint(M.times(-1, halfGauge), tube, behind),
        railPoint(M.times(-1, halfGauge), tube, M.plus(start, carriage)),
        halfTube,
      ),
      drawing: dress("runner-right"),
    },
    pegs: {
      material: "steel",
      color: colors.pegs,
      weight: { type: "measured", kg: M.times(0.1, sledMass) },
      ...strutBetween(
        railPoint(M.times(-1, pegSpan), pegUp, pegAlong),
        railPoint(pegSpan, pegUp, pegAlong),
        pegRadius,
      ),
      drawing: dress("pegs"),
    },
  };

  let totalKg: Measure = massKg;
  if (discs !== undefined) {
    totalKg = M.plus(massKg, M.times(2, discs.load));
    const discOuter: Measure = M.times(0.5, discs.disc);
    for (const [name, side, turn] of [
      ["left", 1, PART_FRAMES.Y_TO_POS_X_ROLL],
      ["right", -1, PART_FRAMES.Y_TO_NEG_X_ROLL],
    ] as const) {
      sledSolids[`discs-${name}`] = {
        material: "steel",
        color: colors.discs,
        weight: { type: "measured", kg: discs.load },
        shape: {
          type: "tube",
          stations: [
            { y: 0, inner: pegRadius, outer: discOuter },
            { y: discs.stack, inner: pegRadius, outer: discOuter },
          ],
        },
        at: railPoint(M.times(side, halfPlateW), pegUp, pegAlong),
        turn,
        drawing: dress(`discs-${name}`),
      };
    }
  }

  const seated: Measure = discs === undefined ? halfPlateW : M.plus(halfPlateW, discs.stack);
  const footTurn = turnedFrame("x", M.times(-1, M.plus(90, incline)));

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: frameSolids,
        sites: {
          seat: {
            at: [0, seat.height, 0],
            surface: { type: "rectangle", width: seat.width, depth: seat.depth },
          },
          backRest: {
            at: [0, backFaceCenterY, backFaceCenterZ],
            turn: turnedFrame("x", M.less(90, back.lean)),
            surface: { type: "rectangle", width: seat.width, depth: back.length },
          },
          leftSeatGrip: {
            at: [halfHoldSpan, holds.height, seatMidZ],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            surface: { type: "span", length: holds.length, radius: holdRadius },
            holds: { turnX: { type: "open" } },
          },
          rightSeatGrip: {
            at: [M.times(-1, halfHoldSpan), holds.height, seatMidZ],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            surface: { type: "span", length: holds.length, radius: holdRadius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
      sled: {
        solids: sledSolids,
        sites: {
          leftFoot: {
            at: railPoint(M.times(0.25, plate.width), plateUp, start),
            turn: footTurn,
            surface: { type: "rectangle", width: halfPlateW, depth: plate.height },
          },
          rightFoot: {
            at: railPoint(M.times(-0.25, plate.width), plateUp, start),
            turn: footTurn,
            surface: { type: "rectangle", width: halfPlateW, depth: plate.height },
          },
          leftPegMount: {
            at: railPoint(seated, pegUp, pegAlong),
            turn: PART_FRAMES.Y_TO_POS_X,
            surface: { type: "round", radius: pegRadius },
          },
          rightPegMount: {
            at: railPoint(M.times(-1, seated), pegUp, pegAlong),
            turn: PART_FRAMES.Y_TO_NEG_X,
            surface: { type: "round", radius: pegRadius },
          },
        },
      },
    },
    joints: {
      press: {
        type: "slide",
        parent: "frame",
        child: "sled",
        at: railPoint(0, plateUp, start),
        turn: turnedFrame("x", M.less(90, incline)),
        range: [0, travel],
      },
    },
    totalKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftSeatGrip", "rightSeatGrip"],
          ["leftFoot", "rightFoot"],
          ["leftPegMount", "rightPegMount"],
        ]),
      ],
    },
  });
}
