import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES as A } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { layeredForm } from "../detail-forms/layeredForm";
import type { IPartTravel } from "../part-templates/IPartTravel";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { chosenBySize } from "../part-templates/chosenBySize";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { STACK_GUIDE } from "../strength-equipment/STACK_GUIDE";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { restingStack } from "./restingStack";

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
    rodSpacing = M.times(0.5, stackWidth),
    pulleyArm = rod,
    carriageHeight = M.times(2, tube),
    carriageDepth = M.times(0.5, tube),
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

  const halfTube: Measure = M.times(0.5, tube);
  const rear: Measure = M.less(depth, tube);
  const between: Measure = M.times(0.5, rear);
  const postHeight: Measure = M.less(height, M.times(2, tube));
  const aheadZ: Measure = M.times(-1, reach);
  const liftedH: Measure = M.times(stackHeight, M.over(selected, stackMass));
  const restingH: Measure = M.less(stackHeight, liftedH);
  const shift: Measure = M.less(high, low);
  const lift: Measure = M.over(draw, ratio);
  const cableRadius: Measure = M.times(0.5, cable);
  const handleRadius: Measure = M.times(0.5, handleDiameter);
  const pulleyRadius: Measure = M.times(0.5, pulley);
  const resting = restingStack(
    M.less(stackMass, selected),
    stackWidth,
    restingH,
    stackDepth,
    colors.stack,
    restingPlates,
  );
  const mounts: Record<string, IStandingBodies.IMount> = {};
  const liftedBottomY = M.plus(tube, restingH);
  const liftedTopY = M.plus(tube, stackHeight);

  const frameSolids: Record<string, IStandingBodies.Solid> = {};
  const frameSites: Record<string, IStandingBodies.ISite> = {};
  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const webs: Record<string, IStandingBodies.IWeb> = {};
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
            x: M.times(0.5, spacing),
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
            x: M.times(-0.5, spacing),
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
      shape: { type: "box", width: M.less(spacing, tube), height: tube, depth: tube },
      at: [0, M.less(height, halfTube), 0],
      drawing: A.tubeX,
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
      at: [cx, halfTube, M.less(M.times(0.5, depth), halfTube)],
      drawing: A.tubeZ,
    };
    frameSolids[`top${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: tube, depth },
      at: [cx, M.less(height, halfTube), M.less(M.times(0.5, depth), halfTube)],
      drawing: A.tubeZ,
    };
    frameSolids[`postFront${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: postHeight, depth: tube },
      at: [cx, M.plus(tube, M.times(0.5, postHeight)), 0],
      drawing: A.tubeY,
    };
    frameSolids[`postRear${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: postHeight, depth: tube },
      at: [cx, M.plus(tube, M.times(0.5, postHeight)), rear],
      drawing: A.tubeY,
    };
    frameSolids[`footFront${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: tube, depth: tube },
      at: [cx, halfTube, 0],
      drawing: A.tubeX,
    };
    frameSolids[`footRear${s}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: tube, depth: tube },
      at: [cx, halfTube, rear],
      drawing: A.tubeX,
    };
    for (const [rname, side] of [["Left", 1], ["Right", -1]] as const) {
      const rx: Measure = M.plus(cx, M.times(side * 0.5, rodSpacing));
      frameSolids[`rod${rname}${s}`] = {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        ...strutBetween([rx, tube, between], [rx, M.less(height, tube), between], M.times(0.5, rod)),
        drawing: ROUND_DRESSES.bar,
      };
    }
    mounts[`stackResting${s}`] = {
      body: "frame",
      at: [cx, M.plus(tube, M.times(0.5, restingH)), between],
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
          at: [cx, M.plus(liftedBottomY, M.times(0.5, liftedH)), between],
          drawing: layeredForm(liftedPlates, A.sheetY),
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
    couplings.push(followingJoint(col.stack, col.draw, M.over(1, ratio)));

    const carriageZ: Measure = M.times(-1, M.plus(halfTube, M.times(0.5, carriageDepth)));
    const carriageFrontZ: Measure = M.times(-1, M.plus(halfTube, carriageDepth));
    const carriageSolids: Record<string, IStandingBodies.Solid> = {
      [`carriage${s}`]: {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        shape: { type: "box", width: tube, height: carriageHeight, depth: carriageDepth },
        at: [cx, low, carriageZ],
        drawing: A.tubeY,
      },
      [`pulleyArm${s}`]: {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        ...strutBetween([cx, low, carriageFrontZ], [cx, low, aheadZ], M.times(0.5, pulleyArm)),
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
    const handleY: Measure = M.less(low, hang);
    const handleDress = hands === undefined ? A.grip : A.twoGrips;

    bodies[pulleyBody] = {
      solids: {
        pulley: {
          material: "composite",
          color: colors.handle,
          weight: { type: "allocated" },
          ...strutBetween(
            [M.less(cx, M.times(0.5, pulleyWidth)), low, aheadZ],
            [M.plus(cx, M.times(0.5, pulleyWidth)), low, aheadZ],
            pulleyRadius,
          ),
          drawing: A.pulley,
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
        ...strutBetween(
          [M.less(cx, M.times(0.5, handleLength)), handleY, aheadZ],
          [M.plus(cx, M.times(0.5, handleLength)), handleY, aheadZ],
          handleRadius,
        ),
        drawing: handleDress,
      },
    };
    if (yoke !== undefined) {
      const yokeY: Measure = M.plus(handleY, yoke);
      handleSolids["yokeMin"] = {
        material: "fabric",
        color: colors.handle,
        weight: { type: "allocated" },
        ...strutBetween(
          [cx, yokeY, aheadZ],
          [M.less(cx, M.times(0.5, handleLength)), handleY, aheadZ],
          cableRadius,
        ),
      };
      handleSolids["yokeMax"] = {
        material: "fabric",
        color: colors.handle,
        weight: { type: "allocated" },
        ...strutBetween(
          [cx, yokeY, aheadZ],
          [M.plus(cx, M.times(0.5, handleLength)), handleY, aheadZ],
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
              at: [M.times(0.5, hands), handleY, aheadZ],
              turn: PART_FRAMES.Y_TO_NEG_Z,
              surface: { type: "span", length: hand, radius: handleRadius },
              holds: { turnX: { type: "open" } },
            },
            rightGrip: {
              at: [M.times(-0.5, hands), handleY, aheadZ],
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
      range: [-180, 180],
    };
    joints[col.aim] = {
      type: "hinge",
      parent: pulleyBody,
      child: aimBody,
      at: [cx, low, aheadZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [-180, 180],
    };
    joints[col.twist] = {
      type: "hinge",
      parent: aimBody,
      child: twistBody,
      at: [cx, low, aheadZ],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      range: [-180, 180],
    };
    joints[col.draw] = {
      type: "slide",
      parent: twistBody,
      child: handleBody,
      at: [cx, handleY, aheadZ],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      range: [0, draw],
    };

    const handleAnchorY: Measure = yoke === undefined ? handleY : M.plus(handleY, yoke);
    webs[`cableDraw${s}`] = {
      material: "steel",
      color: colors.metal,
      lines: [
        [
          { on: pulleyBody, at: [M.less(cx, cableRadius), low, aheadZ] },
          { on: handleBody, at: [M.less(cx, cableRadius), handleAnchorY, aheadZ] },
        ],
        [
          { on: pulleyBody, at: [M.plus(cx, cableRadius), low, aheadZ] },
          { on: handleBody, at: [M.plus(cx, cableRadius), handleAnchorY, aheadZ] },
        ],
      ],
    };
    webs[`cableStack${s}`] = {
      material: "steel",
      color: colors.metal,
      lines: [
        [
          { on: stackBody, at: [M.less(cx, cableRadius), liftedTopY, between] },
          { on: "frame", at: [M.less(cx, cableRadius), M.less(height, tube), between] },
        ],
        [
          { on: stackBody, at: [M.plus(cx, cableRadius), liftedTopY, between] },
          { on: "frame", at: [M.plus(cx, cableRadius), M.less(height, tube), between] },
        ],
      ],
    };
  }

  // Optional seat with knee roller or footplates
  if (seat !== undefined) {
    const frontZ: Measure = M.times(-1, seat.ahead);
    const seatMidZ: Measure = M.less(frontZ, M.times(0.5, seat.depth));
    const seatPostH: Measure = M.less(M.less(seat.height, seat.thickness), tube);
    const railDepth: Measure = M.less(M.times(-1, seatMidZ), halfTube);
    frameSolids["seat"] = {
      material: "composite",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: seat.width, height: seat.thickness, depth: seat.depth },
      at: [0, M.less(seat.height, M.times(0.5, seat.thickness)), seatMidZ],
      drawing: A.cushionY,
    };
    frameSolids["seatPost"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: seatPostH, depth: tube },
      at: [0, M.plus(tube, M.times(0.5, seatPostH)), seatMidZ],
      drawing: A.tubeY,
    };
    frameSolids["seatRail"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: tube, height: tube, depth: railDepth },
      at: [0, halfTube, M.times(-1, M.plus(halfTube, M.times(0.5, railDepth)))],
      drawing: A.tubeZ,
    };
    frameSites["seat"] = {
      at: [0, seat.height, frontZ],
      surface: { type: "rectangle", width: seat.width, depth: seat.depth },
    };

    if (seat.knees !== undefined) {
      const padY: Measure = M.plus(seat.height, seat.knees.rise);
      const padZ: Measure = M.plus(frontZ, seat.knees.ahead);
      const padR: Measure = M.times(0.5, seat.knees.diameter);
      const postR: Measure = M.times(0.5, seat.knees.post ?? M.times(0.5, tube));
      frameSolids["kneeRoller"] = {
        material: "composite",
        color: colors.pads,
        weight: { type: "allocated" },
        ...strutBetween(
          [M.times(-0.5, seat.width), padY, padZ],
          [M.times(0.5, seat.width), padY, padZ],
          padR,
        ),
        drawing: A.foam,
      };
      frameSolids["kneePost"] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        ...strutBetween([0, tube, padZ], [0, padY, padZ], postR),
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
      const plateZ: Measure = M.times(-1, plates.ahead);
      const halfT: Measure = M.times(0.5, plates.thickness);
      const sinT: Measure = M.sine(plates.tilt);
      const cosT: Measure = M.cosine(plates.tilt);
      const centerY: Measure = M.less(plates.rise, M.times(halfT, sinT));
      const centerZ: Measure = M.plus(plateZ, M.times(halfT, cosT));
      for (const [name, side] of [["leftFoot", 1], ["rightFoot", -1]] as const) {
        const px: Measure = M.times(
          side,
          M.plus(M.times(0.5, plates.gap), M.times(0.5, plates.width)),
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
          at: [px, centerY, centerZ],
          turn: turnedFrame("x", plates.tilt),
          drawing: A.treadFront,
        };
        frameSites[name] = {
          at: [px, plates.rise, plateZ],
          turn: turnedFrame("x", M.less(plates.tilt, 90)),
          surface: { type: "rectangle", width: plates.width, depth: plates.length },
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
    webs,
    totalKg: massKg,
    rig: {
      couplings,
      ...(symPairs.length > 0 ? { symmetries: [declareMirrorSymmetry(symPairs, symFlips)] } : {}),
    },
  });
  return passedOn(machine, chosenBySize({
    family: "cableMachine",
    axis: CARRIAGE.axis,
    zero: CARRIAGE.fixed,
    more: CARRIAGE.moving,
    dimension: "carriageShift",
    unit: "m",
    size: shift,
    source: "A pulley that has one height is bolted to its post.",
  }));
}
