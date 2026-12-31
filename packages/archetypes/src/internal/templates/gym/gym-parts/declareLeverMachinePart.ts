import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLeverMachine } from "../../../../templates/gym/AutoMovieArchetypeLeverMachine";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { layeredForm } from "../detail-forms/layeredForm";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { followingJoint } from "../part-templates/followingJoint";
import { turnedFrame } from "../part-templates/turnedFrame";
import { STACK_GUIDE } from "../strength-equipment/STACK_GUIDE";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { floorSupport } from "./floorSupport";
import { restingStack } from "./restingStack";

type Measure = IStandingBodies.Measure;

const DEFAULT_LIFTED_PLATES: number = 8;
const DEFAULT_RESTING_PLATES: number = 10;

/**
 * A selectorized lever machine standing on the floor with its seat front edge over the origin:
 * optional leaned backrest, side holds, lap roller, pivoting lever arms (with roller or
 * handles), and a coupled rear weight stack.
 */
export function declareLeverMachinePart(
  input: AutoMovieArchetypeLeverMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    tube = 0.06,
    massKg = 160,
    seat = { height: 0.55, width: 0.4318, depth: 0.5588, thickness: 0.0508 },
    back,
    holds,
    pivot = { height: 0.5, ahead: 0.05 },
    lever = { arm: 0.35, spacing: 0.52, start: 15, travel: 75, way: "raise" },
    end = { type: "roller", diameter: 0.11 },
    lap,
    stack = {
      mass: 90,
      selected: 40,
      width: 0.3,
      depth: 0.12,
      height: 0.5,
      rise: 0.3,
      behind: 0.95,
      top: 0.9906,
    },
    liftedPlates = DEFAULT_LIFTED_PLATES,
    restingPlates = DEFAULT_RESTING_PLATES,
  } = input;
  const colors = { ...STRENGTH_COLORS.leverMachine, ...input.colors };

  const halfTube: Measure = MEASURE.times(0.5, tube);
  const seatMidZ: Measure = MEASURE.times(-0.5, seat.depth);
  const seatUnderY: Measure = MEASURE.less(seat.height, seat.thickness);
  const rearZ: Measure = MEASURE.times(-1, stack.behind);
  const innerX: Measure = MEASURE.times(0.5, lever.spacing);
  const outerX: Measure = MEASURE.plus(innerX, tube);
  const uprightX: Measure = MEASURE.plus(MEASURE.times(0.5, stack.width), tube);
  const beamedY: Measure = MEASURE.less(stack.top, halfTube);
  const frontZ: Measure = MEASURE.most(pivot.ahead, 0);
  const axleR: Measure = MEASURE.times(0.5, pivot.axle ?? MEASURE.times(0.6, tube));
  const rodR: Measure = MEASURE.times(0.5, stack.rod ?? STACK_GUIDE.rod);
  const rodSpacing: Measure = stack.rodSpacing ?? MEASURE.times(0.5, stack.width);
  const cableR: Measure = MEASURE.times(0.5, stack.cable ?? STACK_GUIDE.cable);
  const raises: boolean = lever.way === "raise";
  const liftedH: Measure = MEASURE.times(stack.height, MEASURE.over(stack.selected, stack.mass));
  const restingH: Measure = MEASURE.less(stack.height, liftedH);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    seat: {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: seat.thickness, depth: seat.depth },
      at: [0, MEASURE.less(seat.height, MEASURE.times(0.5, seat.thickness)), seatMidZ],
      drawing: APPARATUS_DRESSES.cushionY,
    },
    seatPost: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(seatUnderY, halfTube), halfTube),
      at: [0, halfTube, seatMidZ],
      drawing: APPARATUS_DRESSES.tubeY,
    },
    crossSeat: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, outerX), halfTube),
      at: [MEASURE.times(-1, outerX), halfTube, seatMidZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: APPARATUS_DRESSES.tubeY,
    },
    crossRear: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, outerX), halfTube),
      at: [MEASURE.times(-1, outerX), halfTube, rearZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: APPARATUS_DRESSES.tubeY,
    },
    top: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, uprightX), halfTube),
      at: [MEASURE.times(-1, uprightX), beamedY, rearZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: APPARATUS_DRESSES.tubeY,
    },
  };
  const frameSites: Record<string, IStandingBodies.ISite> = {
    seat: {
      at: [0, seat.height, 0],
      surface: { type: "rectangle", width: seat.width, depth: seat.depth },
    },
  };

  if (back !== undefined) {
    const halfBackL: Measure = MEASURE.times(0.5, back.length);
    const halfBackT: Measure = MEASURE.times(0.5, back.thickness);
    const rear = floorSupport({
      part: null,
      offset: { y: seat.height, z: MEASURE.times(-1, seat.depth) },
      turn: { x: MEASURE.times(-1, back.lean) },
      reach: { y: halfBackL, z: MEASURE.times(-1, back.thickness) },
    }, [0, halfTube, seatMidZ], halfTube);
    frameSolids["backPad"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: back.length, depth: back.thickness },
      at: [0, seat.height, MEASURE.times(-1, seat.depth)],
      origin: [0, MEASURE.times(-1, halfBackL), halfBackT],
      turn: turnedFrame("x", MEASURE.times(-1, back.lean)),
      sites: {
        backRest: {
          at: [0, 0, halfBackT],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "rectangle", width: seat.width, depth: back.length },
        },
      },
      drawing: APPARATUS_DRESSES.cushionZ,
    };
    frameSolids["backPost"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: rear.post,
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids["spine"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: rear.tube,
      drawing: APPARATUS_DRESSES.tubeY,
    };
  }

  if (holds !== undefined) {
    const holdBarY: Measure = MEASURE.less(seatUnderY, halfTube);
    const halfHoldSpan: Measure = MEASURE.times(0.5, holds.spacing);
    const halfHoldL: Measure = MEASURE.times(0.5, holds.length);
    const holdR: Measure = MEASURE.times(0.5, holds.diameter);
    frameSolids["holdBar"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(holds.spacing, halfTube),
      at: [MEASURE.times(-1, halfHoldSpan), holdBarY, seatMidZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: APPARATUS_DRESSES.tubeY,
    };
    for (const [name, side, siteId] of [
      ["left", 1, "leftSeatGrip"],
      ["right", -1, "rightSeatGrip"],
    ] as const) {
      const hx: Measure = MEASURE.times(side, halfHoldSpan);
      frameSolids[`holdPost-${name}`] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        shape: roundRod(MEASURE.less(holds.height, holdBarY), holdR),
        at: [hx, holdBarY, seatMidZ],
        drawing: ROUND_DRESSES.bar,
      };
      frameSolids[`hold-${name}`] = {
        material: "rubber",
        color: colors.pads,
        weight: { type: "allocated" },
        shape: roundRod(holds.length, holdR),
        at: [hx, holds.height, MEASURE.less(seatMidZ, halfHoldL)],
        turn: PART_FRAMES.Y_TO_POS_Z,
        drawing: APPARATUS_DRESSES.grip,
      };
      frameSites[siteId] = {
        at: [hx, holds.height, seatMidZ],
        turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
        surface: { type: "span", length: holds.length, radius: holdR },
        holds: { turnX: { type: "open" } },
      };
    }
  }

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const ox: Measure = MEASURE.times(side, outerX);
    const ux: Measure = MEASURE.times(side, uprightX);
    const rx: Measure = MEASURE.times(MEASURE.times(side, 0.5), rodSpacing);
    frameSolids[`skid-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(frontZ, rearZ), halfTube),
      at: [ox, halfTube, frontZ],
      turn: PART_FRAMES.Y_TO_NEG_Z,
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids[`pillar-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(pivot.height, halfTube), halfTube),
      at: [ox, halfTube, pivot.ahead],
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids[`axle-${name}`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, tube), axleR),
      at: [MEASURE.times(side, MEASURE.less(innerX, halfTube)), pivot.height, pivot.ahead],
      turn: side > 0 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
      drawing: ROUND_DRESSES.bar,
    };
    frameSolids[`upright-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(beamedY, halfTube), halfTube),
      at: [ux, halfTube, rearZ],
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids[`rod-${name}`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(stack.top, MEASURE.times(2, tube)), rodR),
      at: [rx, tube, rearZ],
      drawing: ROUND_DRESSES.bar,
    };
  }

  if (lap !== undefined) {
    const lapPostR: Measure = MEASURE.times(0.5, lap.post ?? MEASURE.times(0.5, tube));
    const lapR: Measure = MEASURE.times(0.5, lap.diameter);
    const lapY: Measure = MEASURE.plus(seat.height, lap.rise);
    const lapZ: Measure = MEASURE.times(-1, lap.behind);
    const lapX: Measure = MEASURE.plus(MEASURE.times(0.5, seat.width), lapPostR);
    frameSolids["lapRoller"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, lapX), lapR),
      at: [MEASURE.times(-1, lapX), lapY, lapZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: APPARATUS_DRESSES.foam,
    };
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      const lx: Measure = MEASURE.times(side, lapX);
      frameSolids[`lapPost-${name}`] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        shape: roundRod(lapY, lapPostR),
        at: [lx, 0, lapZ],
        drawing: ROUND_DRESSES.bar,
      };
    }
    frameSites["lapRest"] = {
      at: [0, lapY, lapZ],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      surface: { type: "span", length: seat.width, radius: lapR },
    };
  }

  const mounts: Record<string, IStandingBodies.IMount> = {
    stackResting: {
      body: "frame",
      at: [0, MEASURE.plus(tube, MEASURE.times(0.5, restingH)), rearZ],
      part: restingStack(
        MEASURE.less(stack.mass, stack.selected),
        stack.width,
        restingH,
        stack.depth,
        colors.stack,
        restingPlates,
      ),
    },
  };

  // Draw the arms hanging from their axle. The hinge sets their initial pitch.
  const tipY: Measure = MEASURE.times(-1, lever.arm);
  const leverSolids: Record<string, IStandingBodies.Solid> = {
    armLeft: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(lever.arm, halfTube),
      at: [innerX, 0, 0],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      drawing: APPARATUS_DRESSES.tubeY,
    },
    armRight: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(lever.arm, halfTube),
      at: [MEASURE.times(-1, innerX), 0, 0],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      drawing: APPARATUS_DRESSES.tubeY,
    },
  };
  const leverSites: Record<string, IStandingBodies.ISite> = {};
  const endTurn = raises ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z;

  if (end.type === "roller") {
    const rollerR: Measure = MEASURE.times(0.5, end.diameter);
    leverSolids["roller"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: roundRod(lever.spacing, rollerR),
      at: [MEASURE.times(-1, innerX), tipY, 0],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: APPARATUS_DRESSES.foam,
    };
    leverSites["roller"] = {
      at: [0, tipY, 0],
      turn: endTurn,
      surface: { type: "span", length: MEASURE.less(lever.spacing, tube), radius: rollerR },
      holds: { turnX: { type: "open" } },
    };
  } else {
    const handleR: Measure = MEASURE.times(0.5, end.diameter);
    const heldX: Measure = MEASURE.less(innerX, MEASURE.times(0.5, end.length));
    for (const [name, side, siteId] of [
      ["left", 1, "leftGrip"],
      ["right", -1, "rightGrip"],
    ] as const) {
      leverSolids[`handle-${name}`] = {
        material: "rubber",
        color: colors.pads,
        weight: { type: "allocated" },
        shape: roundRod(end.length, handleR),
        at: [MEASURE.times(side, MEASURE.less(innerX, end.length)), tipY, 0],
        turn: side > 0 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
        drawing: APPARATUS_DRESSES.grip,
      };
      leverSites[siteId] = {
        at: [MEASURE.times(side, heldX), tipY, 0],
        turn: endTurn,
        surface: { type: "span", length: end.length, radius: handleR },
        holds: { turnX: { type: "open" } },
      };
    }
  }

  const liftedBottomY = MEASURE.plus(tube, restingH);
  const liftedTopY = MEASURE.plus(tube, stack.height);

  const symPairs: [string, string][] = [];
  if (holds !== undefined) symPairs.push(["leftSeatGrip", "rightSeatGrip"]);
  if (end.type === "handles") symPairs.push(["leftGrip", "rightGrip"]);

  return declareStandingBodies({
    base: "frame",
    mounts,
    bodies: {
      frame: { solids: frameSolids, sites: frameSites },
      lever: { solids: leverSolids, sites: leverSites },
      stack: {
        solids: {
          stackLifted: {
            material: "steel",
            color: colors.stack,
            weight: { type: "measured", kg: stack.selected },
            shape: { type: "box", width: stack.width, height: liftedH, depth: stack.depth },
            at: [0, MEASURE.plus(liftedBottomY, MEASURE.times(0.5, liftedH)), rearZ],
            drawing: layeredForm(liftedPlates, APPARATUS_DRESSES.sheetY),
          },
        },
      },
    },
    joints: {
      lever: {
        type: "hinge",
        parent: "frame",
        child: "lever",
        at: [0, pivot.height, pivot.ahead],
        turn: {
          turns: [
            { axis: "x", degrees: MEASURE.times(-1, lever.start) },
            { axis: "z", degrees: raises ? 90 : -90 },
          ],
        },
        childPlace: { turn: raises ? PART_FRAMES.Y_TO_NEG_X_ROLL : PART_FRAMES.Y_TO_POS_X_ROLL },
        range: [0, lever.travel],
      },
      stack: {
        type: "slide",
        parent: "frame",
        child: "stack",
        at: [0, liftedTopY, rearZ],
        turn: PART_FRAMES.IDENTITY,
        range: [0, stack.rise],
        drive: "follower",
      },
    },
    lines: {
      cableStack: {
        material: "steel",
        color: colors.metal,
        radius: cableR,
        density: 1,
        from: { on: "stack", at: [0, liftedTopY, rearZ] },
        to: { on: "frame", at: [0, beamedY, rearZ] },
      },
    },
    totalKg: massKg,
    rig: {
      couplings: [followingJoint("stack", "lever", { operator: "/", left: stack.rise, right: lever.travel })],
      ...(symPairs.length > 0 ? { symmetries: [declareMirrorSymmetry(symPairs)] } : {}),
    },
  });
}
