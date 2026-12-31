import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLegPress } from "../../../../templates/gym/AutoMovieArchetypeLegPress";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";
import { floorSupport } from "./floorSupport";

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

  const halfTube: Measure = MEASURE.times(0.5, tube);
  const halfGauge: Measure = MEASURE.times(0.5, gauge);
  const halfPlateW: Measure = MEASURE.times(0.5, plate.width);
  const halfSeatD: Measure = MEASURE.times(0.5, seat.depth);
  const seatMidZ: Measure = MEASURE.times(-1, halfSeatD);
  const seatUnderY: Measure = MEASURE.less(seat.height, seat.thickness);
  const holdBarY: Measure = MEASURE.less(seatUnderY, halfTube);
  const holdRadius: Measure = MEASURE.times(0.5, holds.diameter);
  const halfHoldSpan: Measure = MEASURE.times(0.5, holds.spacing);
  const halfHoldL: Measure = MEASURE.times(0.5, holds.length);

  const halfBackL: Measure = MEASURE.times(0.5, back.length);
  const halfBackT: Measure = MEASURE.times(0.5, back.thickness);
  const rear = floorSupport({
    part: null,
    offset: { y: seat.height, z: MEASURE.times(-1, seat.depth) },
    turn: { x: MEASURE.times(-1, back.lean) },
    reach: { y: halfBackL, z: MEASURE.times(-1, back.thickness) },
  }, [0, halfTube, seatMidZ], halfTube);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    seat: {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: seat.thickness, depth: seat.depth },
      at: [0, MEASURE.less(seat.height, MEASURE.times(0.5, seat.thickness)), seatMidZ],
      drawing: dress("seat"),
    },
    seatPost: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(seatUnderY, halfTube), halfTube),
      at: [0, halfTube, seatMidZ],
      drawing: dress("seat-post"),
    },
    backPad: {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: back.length, depth: back.thickness },
      at: [0, seat.height, MEASURE.times(-1, seat.depth)],
      origin: [0, MEASURE.times(-1, halfBackL), halfBackT],
      turn: { turns: [{ axis: "x", degrees: MEASURE.times(-1, back.lean) }] },
      sites: {
        backRest: {
          at: [0, 0, halfBackT],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "rectangle", width: seat.width, depth: back.length },
        },
      },
      drawing: dress("back-pad"),
    },
    backPost: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: rear.post,
      drawing: dress("back-post"),
    },
    spine: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: rear.tube,
      drawing: dress("spine"),
    },
    spineFront: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(ahead, seatMidZ), halfTube),
      at: [0, halfTube, seatMidZ],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("spine-front"),
    },
    crossFront: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(gauge, halfTube),
      at: [MEASURE.times(-1, halfGauge), halfTube, ahead],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dress("cross-front"),
    },
    holdBar: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(holds.spacing, halfTube),
      at: [MEASURE.times(-1, halfHoldSpan), holdBarY, seatMidZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dress("hold-bar"),
    },
  };

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const gx: Measure = MEASURE.times(side, halfGauge);
    const hx: Measure = MEASURE.times(side, halfHoldSpan);
    const support = floorSupport({
      part: null,
      offset: { x: gx, y: low, z: ahead },
      turn: { x: MEASURE.times(-1, incline) },
      reach: { z: rail },
    }, [gx, halfTube, ahead], halfTube);
    frameSolids[`rail-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(rail, halfTube),
      at: [gx, low, ahead],
      turn: { turns: [{ axis: "x", degrees: MEASURE.less(90, incline) }] },
      drawing: dress(`rail-${name}`),
    };
    frameSolids[`leg-front-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(low, halfTube),
      at: [gx, 0, ahead],
      drawing: dress(`leg-front-${name}`),
    };
    frameSolids[`leg-rear-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: support.post,
      drawing: dress(`leg-rear-${name}`),
    };
    frameSolids[`skid-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: support.tube,
      drawing: dress(`skid-${name}`),
    };
    frameSolids[`hold-post-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(holds.height, holdBarY), holdRadius),
      at: [hx, holdBarY, seatMidZ],
      drawing: dress(`hold-post-${name}`),
    };
    frameSolids[`hold-${name}`] = {
      material: "rubber",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: roundRod(holds.length, holdRadius),
      at: [hx, holds.height, MEASURE.less(seatMidZ, halfHoldL)],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress(`hold-${name}`),
    };
  }

  // In the carriage frame +Z follows the rails and +Y runs up the footplate.
  const behind: Measure = MEASURE.plus(start, plate.thickness);
  const pegRadius: Measure = MEASURE.times(0.5, pegs.diameter);
  const pegSpan: Measure = MEASURE.plus(halfPlateW, pegs.length);
  const pegUp: Measure = MEASURE.plus(halfTube, pegs.rise);
  const pegAlong: Measure = MEASURE.plus(behind, pegRadius);
  const plateUp: Measure = MEASURE.plus(halfTube, MEASURE.times(0.5, plate.height));
  const plateAlong: Measure = MEASURE.plus(start, MEASURE.times(0.5, plate.thickness));

  const sledSolids: Record<string, IStandingBodies.Solid> = {
    footPlate: {
      material: "steel",
      color: colors.footPlate,
      weight: { type: "allocated" },
      shape: { type: "box", width: plate.width, height: plate.height, depth: plate.thickness },
      at: [0, plateUp, plateAlong],
      drawing: dress("foot-plate"),
    },
    runnerLeft: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(carriage, plate.thickness), halfTube),
      at: [halfGauge, tube, behind],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("runner-left"),
    },
    runnerRight: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(carriage, plate.thickness), halfTube),
      at: [MEASURE.times(-1, halfGauge), tube, behind],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("runner-right"),
    },
    pegs: {
      material: "steel",
      color: colors.pegs,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, pegSpan), pegRadius),
      at: [MEASURE.times(-1, pegSpan), pegUp, pegAlong],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dress("pegs"),
    },
  };

  const loads: Record<string, IStandingBodies.Solid> = {};
  let totalKg: Measure = massKg;
  if (discs !== undefined) {
    totalKg = MEASURE.plus(massKg, MEASURE.times(2, discs.load));
    const discOuter: Measure = MEASURE.times(0.5, discs.disc);
    for (const [name, side, turn] of [
      ["left", 1, PART_FRAMES.Y_TO_POS_X_ROLL],
      ["right", -1, PART_FRAMES.Y_TO_NEG_X_ROLL],
    ] as const) {
      loads[`discs-${name}`] = {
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
        at: [MEASURE.times(side, halfPlateW), pegUp, pegAlong],
        turn,
        drawing: dress(`discs-${name}`),
      };
    }
  }

  const seated: Measure = discs === undefined ? halfPlateW : MEASURE.plus(halfPlateW, discs.stack);
  // Disc mounts keep their locating direction horizontal as the rail slope changes.
  const pegMount = (degrees: -90 | 90): IStandingBodies.ITurns => ({
    turns: [
      { axis: "x", degrees: incline },
      { axis: "y", degrees: -90 },
      { axis: "x", degrees },
    ],
  });

  return declareStandingBodies({
    base: "frame",
    mounts: {
      carriage: {
        body: "sled",
        part: declareStandingBodies({
          base: "carrier",
          bodies: { carrier: { solids: sledSolids } },
          totalKg: sledMass,
        }),
      },
    },
    bodies: {
      frame: {
        solids: frameSolids,
        sites: {
          seat: {
            at: [0, seat.height, 0],
            surface: { type: "rectangle", width: seat.width, depth: seat.depth },
          },
          leftSeatGrip: {
            at: [halfHoldSpan, holds.height, seatMidZ],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            surface: { type: "span", length: holds.length, radius: holdRadius },
            holds: { turnX: { type: "open" } },
          },
          rightSeatGrip: {
            at: [MEASURE.times(-1, halfHoldSpan), holds.height, seatMidZ],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            surface: { type: "span", length: holds.length, radius: holdRadius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
      sled: {
        solids: loads,
        sites: {
          leftFoot: {
            at: [MEASURE.times(0.25, plate.width), plateUp, start],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "rectangle", width: halfPlateW, depth: plate.height },
          },
          rightFoot: {
            at: [MEASURE.times(-0.25, plate.width), plateUp, start],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "rectangle", width: halfPlateW, depth: plate.height },
          },
          leftPegMount: {
            at: [seated, pegUp, pegAlong],
            turn: pegMount(-90),
            surface: { type: "round", radius: pegRadius },
          },
          rightPegMount: {
            at: [MEASURE.times(-1, seated), pegUp, pegAlong],
            turn: pegMount(90),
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
        at: [0, low, ahead],
        turn: { turns: [{ axis: "x", degrees: MEASURE.less(90, incline) }] },
        childPlace: { turn: PART_FRAMES.Y_TO_POS_Z },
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
