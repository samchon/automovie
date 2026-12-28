import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLeverMachine } from "../../models/gym/AutoMovieArchetypeLeverMachine";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES as A } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { layeredForm } from "../detail-forms/layeredForm";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { STACK_GUIDE } from "../strength-equipment/STACK_GUIDE";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";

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

  const halfTube: Measure = M.times(0.5, tube);
  const seatMidZ: Measure = M.times(-0.5, seat.depth);
  const seatUnderY: Measure = M.less(seat.height, seat.thickness);
  const rearZ: Measure = M.times(-1, stack.behind);
  const innerX: Measure = M.times(0.5, lever.spacing);
  const outerX: Measure = M.plus(innerX, tube);
  const uprightX: Measure = M.plus(M.times(0.5, stack.width), tube);
  const beamedY: Measure = M.less(stack.top, halfTube);
  const frontZ: Measure = M.most(pivot.ahead, 0);
  const axleR: Measure = M.times(0.5, pivot.axle ?? M.times(0.6, tube));
  const rodR: Measure = M.times(0.5, stack.rod ?? STACK_GUIDE.rod);
  const rodSpacing: Measure = stack.rodSpacing ?? M.times(0.5, stack.width);
  const cableR: Measure = M.times(0.5, stack.cable ?? STACK_GUIDE.cable);
  const raises: boolean = lever.way === "raise";
  const wholeStack: boolean =
    typeof stack.selected === "number" &&
    typeof stack.mass === "number" &&
    stack.selected >= stack.mass;
  const liftedH: Measure = M.times(stack.height, M.over(stack.selected, stack.mass));
  const restingH: Measure = M.less(stack.height, liftedH);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    seat: {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: seat.thickness, depth: seat.depth },
      at: [0, M.less(seat.height, M.times(0.5, seat.thickness)), seatMidZ],
      drawing: A.cushionY,
    },
    seatPost: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, seatMidZ], [0, seatUnderY, seatMidZ], halfTube),
      drawing: A.tubeY,
    },
    crossSeat: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, outerX), halfTube, seatMidZ], [outerX, halfTube, seatMidZ], halfTube),
      drawing: A.tubeY,
    },
    crossRear: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, outerX), halfTube, rearZ], [outerX, halfTube, rearZ], halfTube),
      drawing: A.tubeY,
    },
    top: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, uprightX), beamedY, rearZ], [uprightX, beamedY, rearZ], halfTube),
      drawing: A.tubeY,
    },
  };
  const frameSites: Record<string, IStandingBodies.ISite> = {
    seat: {
      at: [0, seat.height, 0],
      surface: { type: "rectangle", width: seat.width, depth: seat.depth },
    },
  };

  if (back !== undefined) {
    const sinLean: Measure = M.sine(back.lean);
    const cosLean: Measure = M.cosine(back.lean);
    const halfBackL: Measure = M.times(0.5, back.length);
    const halfBackT: Measure = M.times(0.5, back.thickness);
    const faceY: Measure = M.plus(seat.height, M.times(halfBackL, cosLean));
    const faceZ: Measure = M.less(M.times(-1, seat.depth), M.times(halfBackL, sinLean));
    const centerY: Measure = M.less(faceY, M.times(halfBackT, sinLean));
    const centerZ: Measure = M.less(faceZ, M.times(halfBackT, cosLean));
    const backRearY: Measure = M.less(faceY, M.times(back.thickness, sinLean));
    const backRearZ: Measure = M.less(faceZ, M.times(back.thickness, cosLean));
    frameSolids["backPad"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: back.length, depth: back.thickness },
      at: [0, centerY, centerZ],
      turn: turnedFrame("x", M.times(-1, back.lean)),
      drawing: A.cushionZ,
    };
    frameSolids["backPost"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, backRearZ], [0, backRearY, backRearZ], halfTube),
      drawing: A.tubeY,
    };
    frameSolids["spine"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([0, halfTube, backRearZ], [0, halfTube, seatMidZ], halfTube),
      drawing: A.tubeY,
    };
    frameSites["backRest"] = {
      at: [0, faceY, faceZ],
      turn: turnedFrame("x", M.less(90, back.lean)),
      surface: { type: "rectangle", width: seat.width, depth: back.length },
    };
  }

  if (holds !== undefined) {
    const holdBarY: Measure = M.less(seatUnderY, halfTube);
    const halfHoldSpan: Measure = M.times(0.5, holds.spacing);
    const halfHoldL: Measure = M.times(0.5, holds.length);
    const holdR: Measure = M.times(0.5, holds.diameter);
    frameSolids["holdBar"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween(
        [M.times(-1, halfHoldSpan), holdBarY, seatMidZ],
        [halfHoldSpan, holdBarY, seatMidZ],
        halfTube,
      ),
      drawing: A.tubeY,
    };
    for (const [name, side, siteId] of [
      ["left", 1, "leftSeatGrip"],
      ["right", -1, "rightSeatGrip"],
    ] as const) {
      const hx: Measure = M.times(side, halfHoldSpan);
      frameSolids[`holdPost-${name}`] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        ...strutBetween([hx, holdBarY, seatMidZ], [hx, holds.height, seatMidZ], holdR),
        drawing: ROUND_DRESSES.bar,
      };
      frameSolids[`hold-${name}`] = {
        material: "rubber",
        color: colors.pads,
        weight: { type: "allocated" },
        ...strutBetween(
          [hx, holds.height, M.less(seatMidZ, halfHoldL)],
          [hx, holds.height, M.plus(seatMidZ, halfHoldL)],
          holdR,
        ),
        drawing: A.grip,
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
    const ox: Measure = M.times(side, outerX);
    const ux: Measure = M.times(side, uprightX);
    const rx: Measure = M.times(side * 0.5, rodSpacing);
    frameSolids[`skid-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([ox, halfTube, frontZ], [ox, halfTube, rearZ], halfTube),
      drawing: A.tubeY,
    };
    frameSolids[`pillar-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([ox, halfTube, pivot.ahead], [ox, pivot.height, pivot.ahead], halfTube),
      drawing: A.tubeY,
    };
    frameSolids[`axle-${name}`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      ...strutBetween(
        [M.times(side, M.less(innerX, halfTube)), pivot.height, pivot.ahead],
        [M.times(side, M.plus(outerX, halfTube)), pivot.height, pivot.ahead],
        axleR,
      ),
      drawing: ROUND_DRESSES.bar,
    };
    frameSolids[`upright-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([ux, halfTube, rearZ], [ux, beamedY, rearZ], halfTube),
      drawing: A.tubeY,
    };
    frameSolids[`rod-${name}`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      ...strutBetween([rx, tube, rearZ], [rx, M.less(stack.top, tube), rearZ], rodR),
      drawing: ROUND_DRESSES.bar,
    };
  }

  if (lap !== undefined) {
    const lapPostR: Measure = M.times(0.5, lap.post ?? M.times(0.5, tube));
    const lapR: Measure = M.times(0.5, lap.diameter);
    const lapY: Measure = M.plus(seat.height, lap.rise);
    const lapZ: Measure = M.times(-1, lap.behind);
    const lapX: Measure = M.plus(M.times(0.5, seat.width), lapPostR);
    frameSolids["lapRoller"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, lapX), lapY, lapZ], [lapX, lapY, lapZ], lapR),
      drawing: A.foam,
    };
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      const lx: Measure = M.times(side, lapX);
      frameSolids[`lapPost-${name}`] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        ...strutBetween([lx, 0, lapZ], [lx, lapY, lapZ], lapPostR),
        drawing: ROUND_DRESSES.bar,
      };
    }
    frameSites["lapRest"] = {
      at: [0, lapY, lapZ],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      surface: { type: "span", length: seat.width, radius: lapR },
    };
  }

  if (!wholeStack) {
    frameSolids["stackResting"] = {
      material: "steel",
      color: colors.stack,
      weight: { type: "measured", kg: M.less(stack.mass, stack.selected) },
      shape: { type: "box", width: stack.width, height: restingH, depth: stack.depth },
      at: [0, M.plus(tube, M.times(0.5, restingH)), rearZ],
      drawing: layeredForm(restingPlates, A.sheetY),
    };
  }

  // Moving lever body: arm tip at rest hangs down at angle `lever.start` (positive forward +Z)
  const sinStart: Measure = M.sine(lever.start);
  const cosStart: Measure = M.cosine(lever.start);
  const tipY: Measure = M.less(pivot.height, M.times(lever.arm, cosStart));
  const tipZ: Measure = M.plus(pivot.ahead, M.times(lever.arm, sinStart));
  const leverSolids: Record<string, IStandingBodies.Solid> = {
    armLeft: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([innerX, pivot.height, pivot.ahead], [innerX, tipY, tipZ], halfTube),
      drawing: A.tubeY,
    },
    armRight: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween(
        [M.times(-1, innerX), pivot.height, pivot.ahead],
        [M.times(-1, innerX), tipY, tipZ],
        halfTube,
      ),
      drawing: A.tubeY,
    },
  };
  const leverSites: Record<string, IStandingBodies.ISite> = {};
  const endTurn = turnedFrame("x", M.less(raises ? 90 : -90, lever.start));

  if (end.type === "roller") {
    const rollerR: Measure = M.times(0.5, end.diameter);
    leverSolids["roller"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, innerX), tipY, tipZ], [innerX, tipY, tipZ], rollerR),
      drawing: A.foam,
    };
    leverSites["roller"] = {
      at: [0, tipY, tipZ],
      turn: endTurn,
      surface: { type: "span", length: M.less(lever.spacing, tube), radius: rollerR },
      holds: { turnX: { type: "open" } },
    };
  } else {
    const handleR: Measure = M.times(0.5, end.diameter);
    const heldX: Measure = M.less(innerX, M.times(0.5, end.length));
    for (const [name, side, siteId] of [
      ["left", 1, "leftGrip"],
      ["right", -1, "rightGrip"],
    ] as const) {
      leverSolids[`handle-${name}`] = {
        material: "rubber",
        color: colors.pads,
        weight: { type: "allocated" },
        ...strutBetween(
          [M.times(side, M.less(innerX, end.length)), tipY, tipZ],
          [M.times(side, innerX), tipY, tipZ],
          handleR,
        ),
        drawing: A.grip,
      };
      leverSites[siteId] = {
        at: [M.times(side, heldX), tipY, tipZ],
        turn: endTurn,
        surface: { type: "span", length: end.length, radius: handleR },
        holds: { turnX: { type: "open" } },
      };
    }
  }

  const liftedBottomY: Measure = wholeStack ? tube : M.plus(tube, restingH);
  const liftedTopY: Measure = M.plus(liftedBottomY, liftedH);

  const symPairs: [string, string][] = [];
  if (holds !== undefined) symPairs.push(["leftSeatGrip", "rightSeatGrip"]);
  if (end.type === "handles") symPairs.push(["leftGrip", "rightGrip"]);

  return declareStandingBodies({
    base: "frame",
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
            at: [0, M.plus(liftedBottomY, M.times(0.5, liftedH)), rearZ],
            drawing: layeredForm(liftedPlates, A.sheetY),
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
        turn: raises ? PART_FRAMES.Y_TO_NEG_X : PART_FRAMES.Y_TO_POS_X,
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
    webs: {
      cableStack: {
        material: "steel",
        color: colors.metal,
        lines: [
          [
            { on: "stack", at: [M.times(-1, cableR), liftedTopY, rearZ] },
            { on: "frame", at: [M.times(-1, cableR), beamedY, rearZ] },
          ],
          [
            { on: "stack", at: [cableR, liftedTopY, rearZ] },
            { on: "frame", at: [cableR, beamedY, rearZ] },
          ],
        ],
      },
    },
    totalKg: massKg,
    rig: {
      couplings: [followingJoint("stack", "lever", M.over(stack.rise, lever.travel))],
      ...(symPairs.length > 0 ? { symmetries: [declareMirrorSymmetry(symPairs)] } : {}),
    },
  });
}
