import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../../../templates/gym/AutoMovieArchetypeCableMachine";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { layeredForm } from "../detail-forms/layeredForm";
import type { IPartTravel } from "../part-templates/IPartTravel";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { roundRod } from "../part-templates/roundRod";
import { chosenBySize } from "../part-templates/chosenBySize";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { STACK_GUIDE } from "../strength-equipment/STACK_GUIDE";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { restingStack } from "./restingStack";
import { checkEquipmentOptions } from "./checkEquipmentOptions";

type Measure = IStandingBodies.Measure;

const DEFAULT_LIFTED_PLATES: number = 4;
const DEFAULT_RESTING_PLATES: number = 12;

/** The pulley carriage slides or is fixed by the way between its lowest and highest places. */
const CARRIAGE: IPartTravel = { axis: "carriage", moving: "sliding", fixed: "fixed" };

/**
 * A cable machine of one column or two (crossover), with optional sliding pulley carriage,
 * swivelling draw handle geared to a selectorized weight stack, and optional seat with knee
 * roller or footplates.
 */
export function declareCableMachinePart(
  input: AutoMovieArchetypeCableMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = 2.2,
    width = 0.7,
    depth = 0.75,
    tube = 0.06,
    spacing,
    massKg = spacing === undefined ? 180 : 320,
    stackMass = 90,
    selected = 20,
    stackWidth = 0.3,
    stackDepth = 0.15,
    stackHeight = 0.9,
    ratio = 2,
    low = 0.25,
    high = 1.95,
    reach = 0.18,
    pulley = 0.12,
    pulleyWidth = STACK_GUIDE.pulleyWidth,
    rod = STACK_GUIDE.rod,
    rodSpacing = MEASURE.times(0.5, stackWidth),
    pulleyArm = rod,
    carriageHeight = MEASURE.times(2, tube),
    carriageDepth = MEASURE.times(0.5, tube),
    cable = 0.006,
    hang = 0.2,
    draw = 2,
    handleLength = 0.13,
    handleDiameter = 0.032,
    yoke,
    hands,
    hand = 0.12,
    seat,
    liftedPlates = DEFAULT_LIFTED_PLATES,
    restingPlates = DEFAULT_RESTING_PLATES,
  } = input;
  const colors = { ...STRENGTH_COLORS.cableMachine, ...input.colors };

  const halfTube: Measure = MEASURE.times(0.5, tube);
  const rear: Measure = MEASURE.less(depth, tube);
  const between: Measure = MEASURE.times(0.5, rear);
  const postHeight: Measure = MEASURE.less(height, MEASURE.times(2, tube));
  const aheadZ: Measure = MEASURE.times(-1, reach);
  const liftedH: Measure = MEASURE.times(stackHeight, MEASURE.over(selected, stackMass));
  const restingH: Measure = MEASURE.less(stackHeight, liftedH);
  const shift: Measure = MEASURE.less(high, low);
  const lift: Measure = { operator: "/", left: draw, right: ratio };
  const cableRadius: Measure = MEASURE.times(0.5, cable);
  const handleRadius: Measure = MEASURE.times(0.5, handleDiameter);
  const pulleyRadius: Measure = MEASURE.times(0.5, pulley);
  const resting = restingStack(
    MEASURE.less(stackMass, selected),
    stackWidth,
    restingH,
    stackDepth,
    colors.stack,
    restingPlates,
  );
  const mounts: Record<string, IStandingBodies.IMount> = {};
  const liftedBottomY = MEASURE.plus(tube, restingH);
  const liftedTopY = MEASURE.plus(tube, stackHeight);

  const frameSolids: Record<string, IStandingBodies.Solid> = {};
  const frameSites: Record<string, IStandingBodies.ISite> = {};
  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const lines: Record<string, IStandingBodies.ILine> = {};
  const couplings: NonNullable<NonNullable<IStandingBodies["rig"]>["couplings"]>[number][] = [];

  const columns =
    spacing === undefined
      ? ([
          {
            suffix: "",
            x: 0 as Measure,
            carriage: "carriage",
            swing: "swing",
            aim: "aim",
            twist: "twist",
            draw: "draw",
            stack: "stack",
            grip: "grip",
          },
        ] as const)
      : ([
          {
            suffix: "Left",
            x: MEASURE.times(0.5, spacing),
            carriage: "leftCarriage",
            swing: "leftSwing",
            aim: "leftAim",
            twist: "leftTwist",
            draw: "leftDraw",
            stack: "leftStack",
            grip: "leftGrip",
          },
          {
            suffix: "Right",
            x: MEASURE.times(-0.5, spacing),
            carriage: "rightCarriage",
            swing: "rightSwing",
            aim: "rightAim",
            twist: "rightTwist",
            draw: "rightDraw",
            stack: "rightStack",
            grip: "rightGrip",
          },
        ] as const);

  if (spacing !== undefined) {
    frameSolids["crossbeam"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: MEASURE.less(spacing, tube), height: tube, depth: tube },
      at: [0, MEASURE.less(height, halfTube), 0],
      drawing: APPARATUS_DRESSES.tubeX,
    };
  }

  for (const col of columns) {
    const s = col.suffix;
    const cx = col.x;
    frameSolids[`base${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: tube, depth },
      at: [cx, halfTube, MEASURE.less(MEASURE.times(0.5, depth), halfTube)],
      drawing: APPARATUS_DRESSES.tubeZ,
    };
    frameSolids[`top${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: tube, depth },
      at: [cx, MEASURE.less(height, halfTube), MEASURE.less(MEASURE.times(0.5, depth), halfTube)],
      drawing: APPARATUS_DRESSES.tubeZ,
    };
    frameSolids[`postFront${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: postHeight, depth: tube },
      at: [cx, MEASURE.plus(tube, MEASURE.times(0.5, postHeight)), 0],
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids[`postRear${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: postHeight, depth: tube },
      at: [cx, MEASURE.plus(tube, MEASURE.times(0.5, postHeight)), rear],
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids[`footFront${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: tube, depth: tube },
      at: [cx, halfTube, 0],
      drawing: APPARATUS_DRESSES.tubeX,
    };
    frameSolids[`footRear${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: tube, depth: tube },
      at: [cx, halfTube, rear],
      drawing: APPARATUS_DRESSES.tubeX,
    };
    for (const [rname, side] of [["Left", 1], ["Right", -1]] as const) {
      const rx: Measure = MEASURE.plus(cx, MEASURE.times(MEASURE.times(side, 0.5), rodSpacing));
      frameSolids[`rod${rname}${s}`] = {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        shape: roundRod(MEASURE.less(height, MEASURE.times(2, tube)), MEASURE.times(0.5, rod)),
        at: [rx, tube, between],
        drawing: ROUND_DRESSES.bar,
      };
    }
    mounts[`stackResting${s}`] = {
      body: "frame",
      at: [cx, MEASURE.plus(tube, MEASURE.times(0.5, restingH)), between],
      part: resting,
    };

    const stackBody = `stack${s}`;
    bodies[stackBody] = {
      solids: {
        stackLifted: {
          material: "steel",
          color: colors.stack,
          weight: { type: "measured", kg: selected },
          shape: { type: "box", width: stackWidth, height: liftedH, depth: stackDepth },
          at: [cx, MEASURE.plus(liftedBottomY, MEASURE.times(0.5, liftedH)), between],
          drawing: layeredForm(liftedPlates, APPARATUS_DRESSES.sheetY),
        },
      },
    };
    joints[col.stack] = {
      type: "slide",
      parent: "frame",
      child: stackBody,
      at: [cx, liftedTopY, between],
      turn: PART_FRAMES.IDENTITY,
      range: [0, lift],
      drive: "follower",
    };
    couplings.push(followingJoint(col.stack, col.draw, MEASURE.over(1, ratio)));

    const carriageZ: Measure = MEASURE.times(-1, MEASURE.plus(halfTube, MEASURE.times(0.5, carriageDepth)));
    const carriageFrontZ: Measure = MEASURE.times(-1, MEASURE.plus(halfTube, carriageDepth));
    const carriageSolids: Record<string, IStandingBodies.Solid> = {
      [`carriage${s}`]: {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        shape: { type: "box", width: tube, height: carriageHeight, depth: carriageDepth },
        at: [cx, low, carriageZ],
        drawing: APPARATUS_DRESSES.tubeY,
      },
      [`pulleyArm${s}`]: {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        shape: roundRod(MEASURE.less(carriageFrontZ, aheadZ), MEASURE.times(0.5, pulleyArm)),
        at: [cx, low, carriageFrontZ],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        drawing: ROUND_DRESSES.bar,
      },
    };

    const carriageBody = `carriageBody${s}`;
    bodies[carriageBody] = { solids: carriageSolids };
    joints[col.carriage] = {
      type: "slide",
      parent: "frame",
      child: carriageBody,
      at: [cx, low, carriageFrontZ],
      turn: PART_FRAMES.IDENTITY,
      range: [0, shift],
      travel: CARRIAGE,
    };

    const pulleyBody = `pulleyBody${s}`;
    const aimBody = `aimBody${s}`;
    const twistBody = `twistBody${s}`;
    const handleBody = `handleBody${s}`;
    const handleY: Measure = MEASURE.less(low, hang);
    const handleDress = hands === undefined || spacing !== undefined ? APPARATUS_DRESSES.grip : APPARATUS_DRESSES.twoGrips;

    bodies[pulleyBody] = {
      solids: {
        pulley: {
          material: "composite",
          color: colors.handle,
          weight: { type: "allocated" },
          shape: roundRod(pulleyWidth, pulleyRadius),
          at: [MEASURE.less(cx, MEASURE.times(0.5, pulleyWidth)), low, aheadZ],
          turn: PART_FRAMES.Y_TO_POS_X,
          drawing: APPARATUS_DRESSES.pulley,
        },
      },
    };
    bodies[aimBody] = {};
    bodies[twistBody] = {};

    const handleSolids: Record<string, IStandingBodies.Solid> = {
      handle: {
        material: "composite",
        color: colors.handle,
        weight: { type: "allocated" },
        shape: roundRod(handleLength, handleRadius),
        at: [MEASURE.less(cx, MEASURE.times(0.5, handleLength)), handleY, aheadZ],
        turn: PART_FRAMES.Y_TO_POS_X,
        drawing: handleDress,
      },
    };
    if (yoke !== undefined) {
      const yokeY: Measure = MEASURE.plus(handleY, yoke);
      handleSolids["yokeMin"] = {
        material: "fabric",
        color: colors.handle,
        weight: { type: "allocated" },
        ...strutBetween(
          [cx, yokeY, aheadZ],
          [MEASURE.less(cx, MEASURE.times(0.5, handleLength)), handleY, aheadZ],
          cableRadius,
        ),
      };
      handleSolids["yokeMax"] = {
        material: "fabric",
        color: colors.handle,
        weight: { type: "allocated" },
        ...strutBetween(
          [cx, yokeY, aheadZ],
          [MEASURE.plus(cx, MEASURE.times(0.5, handleLength)), handleY, aheadZ],
          cableRadius,
        ),
      };
    }

    const handleSites: Record<string, IStandingBodies.ISite> =
      hands === undefined || spacing !== undefined
        ? {
            [col.grip]: {
              at: [cx, handleY, aheadZ],
              turn: PART_FRAMES.Y_TO_NEG_Z,
              surface: { type: "span", length: handleLength, radius: handleRadius },
              holds: { turnX: { type: "open" } },
            },
          }
        : {
            leftGrip: {
              at: [MEASURE.times(0.5, hands), handleY, aheadZ],
              turn: PART_FRAMES.Y_TO_NEG_Z,
              surface: { type: "span", length: hand, radius: handleRadius },
              holds: { turnX: { type: "open" } },
            },
            rightGrip: {
              at: [MEASURE.times(-0.5, hands), handleY, aheadZ],
              turn: PART_FRAMES.Y_TO_NEG_Z,
              surface: { type: "span", length: hand, radius: handleRadius },
              holds: { turnX: { type: "open" } },
            },
          };

    bodies[handleBody] = { solids: handleSolids, sites: handleSites };

    joints[col.swing] = {
      type: "hinge",
      parent: carriageBody,
      child: pulleyBody,
      at: [cx, low, aheadZ],
      turn: PART_FRAMES.IDENTITY,
      range: "endless",
    };
    joints[col.aim] = {
      type: "hinge",
      parent: pulleyBody,
      child: aimBody,
      at: [cx, low, aheadZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: "endless",
    };
    joints[col.twist] = {
      type: "hinge",
      parent: aimBody,
      child: twistBody,
      at: [cx, low, aheadZ],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      range: "endless",
    };
    joints[col.draw] = {
      type: "slide",
      parent: twistBody,
      child: handleBody,
      at: [cx, handleY, aheadZ],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      range: [0, draw],
    };

    const handleAnchorY: Measure = yoke === undefined ? handleY : MEASURE.plus(handleY, yoke);
    lines[`cableDraw${s}`] = {
      material: "steel",
      color: colors.metal,
      radius: cableRadius,
      density: 1,
      from: { on: pulleyBody, at: [cx, low, aheadZ] },
      to: { on: handleBody, at: [cx, handleAnchorY, aheadZ] },
    };
    lines[`cableStack${s}`] = {
      material: "steel",
      color: colors.metal,
      radius: cableRadius,
      density: 1,
      from: { on: stackBody, at: [cx, liftedTopY, between] },
      to: { on: "frame", at: [cx, MEASURE.less(height, tube), between] },
    };
  }

  // Optional seat with knee roller or footplates
  if (seat !== undefined) {
    const frontZ: Measure = MEASURE.times(-1, seat.ahead);
    const seatMidZ: Measure = MEASURE.less(frontZ, MEASURE.times(0.5, seat.depth));
    const seatPostH: Measure = MEASURE.less(MEASURE.less(seat.height, seat.thickness), tube);
    const railDepth: Measure = MEASURE.less(MEASURE.times(-1, seatMidZ), halfTube);
    frameSolids["seat"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: seat.thickness, depth: seat.depth },
      at: [0, MEASURE.less(seat.height, MEASURE.times(0.5, seat.thickness)), seatMidZ],
      drawing: APPARATUS_DRESSES.cushionY,
    };
    frameSolids["seatPost"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: seatPostH, depth: tube },
      at: [0, MEASURE.plus(tube, MEASURE.times(0.5, seatPostH)), seatMidZ],
      drawing: APPARATUS_DRESSES.tubeY,
    };
    frameSolids["seatRail"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: tube, depth: railDepth },
      at: [0, halfTube, MEASURE.times(-1, MEASURE.plus(halfTube, MEASURE.times(0.5, railDepth)))],
      drawing: APPARATUS_DRESSES.tubeZ,
    };
    frameSites["seat"] = {
      at: [0, seat.height, frontZ],
      surface: { type: "rectangle", width: seat.width, depth: seat.depth },
    };

    if (seat.knees !== undefined) {
      const padY: Measure = MEASURE.plus(seat.height, seat.knees.rise);
      const padZ: Measure = MEASURE.plus(frontZ, seat.knees.ahead);
      const padR: Measure = MEASURE.times(0.5, seat.knees.diameter);
      const postR: Measure = MEASURE.times(0.5, seat.knees.post ?? MEASURE.times(0.5, tube));
      frameSolids["kneeRoller"] = {
        material: "composite",
        color: colors.pads,
        weight: { type: "allocated" },
        shape: roundRod(seat.width, padR),
        at: [MEASURE.times(-0.5, seat.width), padY, padZ],
        turn: PART_FRAMES.Y_TO_POS_X,
        drawing: APPARATUS_DRESSES.foam,
      };
      frameSolids["kneePost"] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        shape: roundRod(MEASURE.less(padY, tube), postR),
        at: [0, tube, padZ],
        drawing: ROUND_DRESSES.bar,
      };
      frameSites["kneeRest"] = {
        at: [0, padY, padZ],
        turn: PART_FRAMES.Y_TO_NEG_Y,
        surface: { type: "span", length: seat.width, radius: padR },
      };
    }

    if (seat.plates !== undefined) {
      const plates = seat.plates;
      const plateZ: Measure = MEASURE.times(-1, plates.ahead);
      const halfT: Measure = MEASURE.times(0.5, plates.thickness);
      for (const [name, side] of [["leftFoot", 1], ["rightFoot", -1]] as const) {
        const px: Measure = MEASURE.times(
          side,
          MEASURE.plus(MEASURE.times(0.5, plates.gap), MEASURE.times(0.5, plates.width)),
        );
        frameSolids[`plate-${name}`] = {
          material: "rubber",
          color: colors.footplates,
          weight: { type: "allocated" },
          shape: {
            type: "box",
            width: plates.width,
            height: plates.length,
            depth: plates.thickness,
          },
          at: [px, plates.rise, plateZ],
          origin: [0, 0, MEASURE.times(-1, halfT)],
          turn: turnedFrame("x", plates.tilt),
          drawing: APPARATUS_DRESSES.treadFront,
          sites: {
            [name]: {
              at: [0, 0, MEASURE.times(-1, halfT)],
              turn: PART_FRAMES.Y_TO_NEG_Z,
              surface: { type: "rectangle", width: plates.width, depth: plates.length },
            },
          },
        };
      }
    }
  }

  const symPairs: [string, string][] = [];
  const symFlips: string[] = [];
  if (spacing !== undefined) {
    for (const key of ["Grip", "Swing", "Aim", "Twist", "Draw", "Stack", "Carriage"] as const) {
      symPairs.push([`left${key}`, `right${key}`]);
    }
    symFlips.push("leftSwing", "rightSwing", "leftTwist", "rightTwist");
  } else {
    symFlips.push("swing", "twist");
    if (hands !== undefined) symPairs.push(["leftGrip", "rightGrip"]);
  }
  if (seat?.plates !== undefined) {
    symPairs.push(["leftFoot", "rightFoot"]);
  }

  const machine = declareStandingBodies({
    base: "frame",
    mounts,
    bodies: {
      frame: { solids: frameSolids, sites: frameSites },
      ...bodies,
    },
    joints,
    lines,
    totalKg: massKg,
    rig: {
      couplings,
      ...(symPairs.length > 0 ? { symmetries: [declareMirrorSymmetry(symPairs, symFlips)] } : {}),
    },
  });
  const options = checkEquipmentOptions(chosenBySize({
    family: "cableMachine",
    axis: CARRIAGE.axis,
    zero: CARRIAGE.fixed,
    more: CARRIAGE.moving,
    dimension: "carriageShift",
    unit: "m",
    size: shift,
    source: "A pulley that has one height is bolted to its post.",
  }), "handle", spacing !== undefined ? "crossover" : hands === undefined ? "single" : "paired",
    { crossover: [], single: [], paired: ["hands", "hand"] }, { hands, hand: input.hand });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(machine, options) },
    joins: {},
    ...forwarded("drawn", machine),
  });
}
