import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../../../templates/gym/AutoMovieArchetypeExerciseBike";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { CRANK_OFFSETS } from "../part-templates/CRANK_OFFSETS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { followingJoint } from "../part-templates/followingJoint";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { EXERCISE_BIKE_REFERENCE } from "../training-apparatus/EXERCISE_BIKE_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

const PIN_SHARE: number = 0.8;

/**
 * A stationary exercise bike standing on its floor base with bottom bracket over the origin,
 * front toward `+Z`, rotating crank with counter-rotating level pedals, optional geared
 * flywheel, and optional adjustable saddle and handlebar posts.
 */
export function declareExerciseBikePart(
  input: AutoMovieArchetypeExerciseBike.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    saddleHeight = 0.925,
    handlebarHeight = 1.075,
    handlebarWidth = 0.5,
    saddleWidth = 0.16,
    crank = 0.17,
    bracket = 0.3,
    reach = 0.45,
    setback = 0.2,
    stance = 0.16,
    grip = 0.03,
    hand = 0.12,
    pedalWidth = 0.09,
    pedalDepth = 0.08,
    pedalThickness = 0.02,
    saddleDepth = 0.26,
    saddleThickness = 0.03,
    baseHeight = 0.06,
    tube = 0.025,
    crankRadius = 0.01,
    length = EXERCISE_BIKE_REFERENCE.length,
    width = EXERCISE_BIKE_REFERENCE.width,
    massKg = EXERCISE_BIKE_REFERENCE.mass,
    pin = MEASURE.times(PIN_SHARE, tube),
    flywheel,
    saddleSlide,
    barSlide,
  } = input;
  const colors = { ...TRAINING_COLORS.exerciseBike, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.exerciseBike, piece);

  const aft: Measure = MEASURE.times(-1, setback);
  const halfStance: Measure = MEASURE.times(0.5, stance);
  const halfBarW: Measure = MEASURE.times(0.5, handlebarWidth);
  const gripRadius: Measure = MEASURE.times(0.5, grip);
  const saddleBottomY: Measure = MEASURE.less(saddleHeight, saddleThickness);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    base: {
      material: "steel",
      color: colors.base,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: baseHeight, depth: length },
      at: [0, MEASURE.times(0.5, baseHeight), 0],
      drawing: dress("base"),
    },
  };

  if (saddleSlide?.rise === undefined) {
    frameSolids["seatPost"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(saddleBottomY, baseHeight), tube),
      at: [0, baseHeight, aft],
      drawing: dress("seatPost"),
    };
  } else {
    frameSolids["seatPost"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, inner: pin, outer: tube },
          { y: MEASURE.less(saddleBottomY, baseHeight), inner: pin, outer: tube },
        ],
      },
      at: [0, baseHeight, aft],
      drawing: dress("seatPost"),
    };
  }

  if (barSlide?.rise === undefined) {
    frameSolids["stem"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(handlebarHeight, baseHeight), tube),
      at: [0, baseHeight, reach],
      drawing: dress("stem"),
    };
  } else {
    frameSolids["stem"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, inner: pin, outer: tube },
          { y: MEASURE.less(handlebarHeight, baseHeight), inner: pin, outer: tube },
        ],
      },
      at: [0, baseHeight, reach],
      drawing: dress("stem"),
    };
  }

  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const couplings: NonNullable<NonNullable<IStandingBodies["rig"]>["couplings"]>[number][] = [];

  if (flywheel === undefined) {
    frameSolids["downTube"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(reach, tube),
      at: [0, bracket, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("downTube"),
    };
  } else {
    const front: Measure = MEASURE.most(reach, flywheel.ahead);
    const apart: Measure = MEASURE.plus(
      MEASURE.times(0.5, flywheel.thickness),
      MEASURE.times(2, flywheel.stay),
    );
    const negApart: Measure = MEASURE.times(-1, apart);
    frameSolids["stayLeft"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(front, flywheel.stay),
      at: [apart, bracket, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("stay-left"),
    };
    frameSolids["stayRight"] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(front, flywheel.stay),
      at: [negApart, bracket, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("stay-right"),
    };
    for (const [name, z] of [
      ["bottomBracket", 0],
      ["flywheelAxle", flywheel.ahead],
      ["stemBridge", reach],
    ] as const) {
      frameSolids[name] = {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        ...strutBetween([negApart, bracket, z], [apart, bracket, z], flywheel.stay),
      };
    }
    bodies["flywheel"] = {
      solids: {
        flywheel: {
          material: "steel",
          color: colors.flywheel,
          weight: { type: "measured", kg: flywheel.mass },
          shape: roundRod(flywheel.thickness, MEASURE.times(0.5, flywheel.diameter)),
          at: [MEASURE.times(-0.5, flywheel.thickness), bracket, flywheel.ahead],
          turn: PART_FRAMES.Y_TO_POS_X,
          drawing: dress("flywheel"),
        },
      },
    };
    joints["flywheel"] = {
      type: "hinge",
      parent: "frame",
      child: "flywheel",
      at: [0, bracket, flywheel.ahead],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: "endless",
      drive: "follower",
    };
    couplings.push(followingJoint("flywheel", "crank", flywheel.ratio));
  }

  // Saddle and optional saddle slides
  const saddleSolid: IStandingBodies.Solid = {
    material: "composite",
    color: colors.saddle,
    weight: { type: "allocated" },
    shape: { type: "box", width: saddleWidth, height: saddleThickness, depth: saddleDepth },
    at: [0, MEASURE.less(saddleHeight, MEASURE.times(0.5, saddleThickness)), aft],
    drawing: dress("saddle"),
  };
  const seatSite: IStandingBodies.ISite = {
    at: [0, saddleHeight, MEASURE.plus(aft, MEASURE.times(0.5, saddleDepth))],
    surface: { type: "rectangle", width: saddleWidth, depth: saddleDepth },
  };
  const saddlePinSolid: IStandingBodies.Solid = {
    material: "steel",
    color: colors.alloy,
    weight: { type: "allocated" },
    shape: roundRod(MEASURE.less(saddleBottomY, baseHeight), pin),
    at: [0, baseHeight, aft],
    drawing: dress("saddlePin"),
  };

  if (saddleSlide?.rise !== undefined && saddleSlide?.shift !== undefined) {
    bodies["saddlePost"] = { solids: { saddlePin: saddlePinSolid } };
    bodies["saddle"] = { solids: { saddle: saddleSolid }, sites: { seat: seatSite } };
    joints["saddleRise"] = {
      type: "slide",
      parent: "frame",
      child: "saddlePost",
      at: [0, saddleBottomY, aft],
      turn: PART_FRAMES.IDENTITY,
      range: [0, saddleSlide.rise],
    };
    joints["saddleShift"] = {
      type: "slide",
      parent: "saddlePost",
      child: "saddle",
      at: [0, saddleBottomY, aft],
      turn: PART_FRAMES.Y_TO_POS_Z,
      range: [MEASURE.times(-1, saddleSlide.shift), saddleSlide.shift],
    };
  } else if (saddleSlide?.rise !== undefined) {
    bodies["saddle"] = {
      solids: { saddlePin: saddlePinSolid, saddle: saddleSolid },
      sites: { seat: seatSite },
    };
    joints["saddleRise"] = {
      type: "slide",
      parent: "frame",
      child: "saddle",
      at: [0, saddleBottomY, aft],
      turn: PART_FRAMES.IDENTITY,
      range: [0, saddleSlide.rise],
    };
  } else if (saddleSlide?.shift !== undefined) {
    bodies["saddle"] = { solids: { saddle: saddleSolid }, sites: { seat: seatSite } };
    joints["saddleShift"] = {
      type: "slide",
      parent: "frame",
      child: "saddle",
      at: [0, saddleBottomY, aft],
      turn: PART_FRAMES.Y_TO_POS_Z,
      range: [MEASURE.times(-1, saddleSlide.shift), saddleSlide.shift],
    };
  } else {
    frameSolids["saddle"] = saddleSolid;
  }

  // Handlebar and optional bar slides
  const barSolid: IStandingBodies.Solid = {
    material: "composite",
    color: colors.handlebar,
    weight: { type: "allocated" },
    shape: roundRod(handlebarWidth, gripRadius),
    at: [MEASURE.times(-1, halfBarW), handlebarHeight, reach],
    turn: PART_FRAMES.Y_TO_POS_X,
    drawing: dress("handlebar"),
  };
  const barSites: Record<string, IStandingBodies.ISite> = {
    leftGrip: {
      at: [MEASURE.less(halfBarW, MEASURE.times(0.5, hand)), handlebarHeight, reach],
      surface: { type: "span", length: hand, radius: gripRadius },
      holds: { turnX: { type: "open" } },
    },
    rightGrip: {
      at: [MEASURE.times(-1, MEASURE.less(halfBarW, MEASURE.times(0.5, hand))), handlebarHeight, reach],
      surface: { type: "span", length: hand, radius: gripRadius },
      holds: { turnX: { type: "open" } },
    },
  };
  const barPinSolid: IStandingBodies.Solid = {
    material: "steel",
    color: colors.alloy,
    weight: { type: "allocated" },
    shape: roundRod(MEASURE.less(handlebarHeight, baseHeight), pin),
    at: [0, baseHeight, reach],
    drawing: dress("barPin"),
  };
  const barSlideSolid: IStandingBodies.Solid | undefined =
    barSlide?.shift === undefined
      ? undefined
      : {
          material: "steel",
          color: colors.alloy,
          weight: { type: "allocated" },
          shape: roundRod(MEASURE.times(2, barSlide.shift), pin),
          at: [0, handlebarHeight, MEASURE.less(reach, barSlide.shift)],
          turn: PART_FRAMES.Y_TO_POS_Z,
          drawing: dress("barSlide"),
        };

  if (barSlide?.rise !== undefined && barSlide?.shift !== undefined) {
    bodies["barPost"] = { solids: { barPin: barPinSolid } };
    bodies["handlebar"] = {
      solids: { handlebar: barSolid, ...(barSlideSolid ? { barSlide: barSlideSolid } : {}) },
      sites: barSites,
    };
    joints["barRise"] = {
      type: "slide",
      parent: "frame",
      child: "barPost",
      at: [0, handlebarHeight, reach],
      turn: PART_FRAMES.IDENTITY,
      range: [0, barSlide.rise],
    };
    joints["barShift"] = {
      type: "slide",
      parent: "barPost",
      child: "handlebar",
      at: [0, handlebarHeight, reach],
      turn: PART_FRAMES.Y_TO_POS_Z,
      range: [MEASURE.times(-1, barSlide.shift), barSlide.shift],
    };
  } else if (barSlide?.rise !== undefined) {
    bodies["handlebar"] = {
      solids: { barPin: barPinSolid, handlebar: barSolid },
      sites: barSites,
    };
    joints["barRise"] = {
      type: "slide",
      parent: "frame",
      child: "handlebar",
      at: [0, handlebarHeight, reach],
      turn: PART_FRAMES.IDENTITY,
      range: [0, barSlide.rise],
    };
  } else if (barSlide?.shift !== undefined) {
    bodies["handlebar"] = {
      solids: { handlebar: barSolid, ...(barSlideSolid ? { barSlide: barSlideSolid } : {}) },
      sites: barSites,
    };
    joints["barShift"] = {
      type: "slide",
      parent: "frame",
      child: "handlebar",
      at: [0, handlebarHeight, reach],
      turn: PART_FRAMES.Y_TO_POS_Z,
      range: [MEASURE.times(-1, barSlide.shift), barSlide.shift],
    };
  } else {
    frameSolids["handlebar"] = barSolid;
  }

  // Crank & counter-rotating pedals
  bodies["crank"] = {
    solids: {
      axle: {
        material: "steel",
        color: colors.frame,
        weight: { type: "allocated" },
        shape: roundRod(stance, crankRadius),
        at: [MEASURE.times(-1, halfStance), bracket, 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        drawing: dress("axle"),
      },
      crankLeft: {
        material: "steel",
        color: colors.alloy,
        weight: { type: "allocated" },
        shape: roundRod(crank, crankRadius),
        at: [halfStance, bracket, 0],
        drawing: dress("crank-left"),
      },
      crankRight: {
        material: "steel",
        color: colors.alloy,
        weight: { type: "allocated" },
        shape: roundRod(crank, crankRadius),
        at: [MEASURE.times(-1, halfStance), bracket, 0],
        turn: PART_FRAMES.Y_TO_NEG_Y,
        drawing: dress("crank-right"),
      },
    },
  };
  joints["crank"] = {
    type: "hinge",
    parent: "frame",
    child: "crank",
    at: [halfStance, bracket, 0],
    turn: PART_FRAMES.Y_TO_POS_X,
    range: "endless",
  };

  for (const [side, sign, pedalSite] of [
    ["left", 1, "leftPedal"],
    ["right", -1, "rightPedal"],
  ] as const) {
    const pinY: Measure = MEASURE.plus(bracket, MEASURE.times(sign, crank));
    const pedalX: Measure = MEASURE.times(sign, MEASURE.plus(halfStance, MEASURE.times(0.5, pedalWidth)));
    bodies[`pedal-${side}`] = {
      solids: {
        pedal: {
          material: "composite",
          color: colors.pedals,
          weight: { type: "allocated" },
          shape: { type: "box", width: pedalWidth, height: pedalThickness, depth: pedalDepth },
          at: [pedalX, MEASURE.less(pinY, MEASURE.times(0.5, pedalThickness)), 0],
          drawing: dress(`pedal-${side}`),
        },
      },
      sites: {
        [pedalSite]: {
          at: [pedalX, pinY, 0],
          surface: { type: "rectangle", width: pedalWidth, depth: pedalDepth },
        },
      },
    };
    joints[`${side}Spindle`] = {
      type: "hinge",
      parent: "crank",
      child: `pedal-${side}`,
      at: [pedalX, pinY, 0],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: "endless",
      drive: "follower",
    };
    couplings.push(followingJoint(`${side}Spindle`, "crank", -1));
  }

  const frameSites: Record<string, IStandingBodies.ISite> = {
    ...(saddleSlide?.rise === undefined && saddleSlide?.shift === undefined ? { seat: seatSite } : {}),
    ...(barSlide?.rise === undefined && barSlide?.shift === undefined ? barSites : {}),
  };

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: { solids: frameSolids, sites: frameSites },
      ...bodies,
    },
    joints,
    totalKg: massKg,
    rig: {
      couplings,
      symmetries: [
        declareMirrorSymmetry(
          [
            ["leftGrip", "rightGrip"],
            ["leftPedal", "rightPedal"],
            ["leftSpindle", "rightSpindle"],
          ],
          [],
          CRANK_OFFSETS,
        ),
      ],
    },
  });
}
