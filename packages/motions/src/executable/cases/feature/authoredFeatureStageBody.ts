import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import type { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

type Triple = readonly [number, number, number];
type Joints = Partial<Record<AutoMovieHumanoidBone, Triple>>;

const LOCATION = here();

function bothArms(shoulder: Triple, elbow: number): Joints {
  return {
    leftUpperArm: shoulder,
    rightUpperArm: shoulder,
    leftLowerArm: [elbow, 0, 0],
    rightLowerArm: [elbow, 0, 0],
  };
}

function danceSteps(
  pattern: readonly (readonly [AutoMovieHumanSide, number, number])[],
): readonly [AutoMovieMotionHumanWorkout.IStep, ...AutoMovieMotionHumanWorkout.IStep[]] {
  const items = pattern.map(([side, x, z], index): AutoMovieMotionHumanWorkout.IStep => ({
    leave: `leave${index + 1}`,
    time: `beat${index + 1}`,
    side,
    target: {
      type: "proportional",
      of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
      axes: "heading",
      x: { metres: x },
      z: { metres: z },
    },
  }));
  const [first, ...rest] = items;
  return [first!, ...rest];
}

function dancePlanted(
  sides: readonly [AutoMovieHumanSide, ...AutoMovieHumanSide[]],
): readonly [AutoMovieMotionHumanWorkout.IBeat, ...AutoMovieMotionHumanWorkout.IBeat[]] {
  const items = sides.map((side, index): AutoMovieMotionHumanWorkout.IBeat => ({
    leave: `leave${index + 1}`,
    time: `beat${index + 1}`,
    side,
  }));
  const [first, ...rest] = items;
  return [first!, ...rest];
}

/**
 * Gait, dance, floor and gymnastics inputs of the feature cases. The numbers are authored
 * choices of a performance and no source gives them.
 */
export function authoredFeatureStageBody(): Pick<
  listMotionFeatureFamilies.IStaging,
  "gait" | "exercise" | "floor" | "gymnastics"
> {
  const floorTransfer: AutoMovieMotionHumanFloor.IStandingTransfer = { kneel: 0.8, stage: 0.8, hold: 0.5 };
  const hipTransfer: AutoMovieMotionHumanFloor.IStandingTransfer & AutoMovieMotionHumanFloor.IHip = {
    ...floorTransfer, lead: "right", side: "right",
  };
  const rise: Parameters<typeof AutoMovieMotionHumanFloor.getUp>[0] = {
    lead: "right",
    route: [
      { stage: "sit", seconds: 1.2, posture: { both: { hip: 90, knee: 90 } } },
      { stage: "squat", seconds: 1.2, posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } } },
      { stage: "stood", seconds: 1.2, posture: { trunk: { pitch: 0 } } },
    ],
  };
  const tuck: IAutoMovieMotionHumanExerciseKey.IShape = {
    trunk: { spine: [30, 0, 0], neck: 25 },
    both: { hip: 110, knee: 125 },
  };
  const roll: AutoMovieMotionHumanFloor.IRoll = {
    tuck,
    crouch: 0.8,
    invert: 0.5,
    land: 0.5,
    rise: 1,
  };

  return {
    gait: {
      tiptoe: {
        stride: 0.8,
        gait: { froude: 0.04, heels: 14.7, arms: { shoulder: 2, elbow: 30, swing: 0 } },
      },
      stroll: { stride: 0.9, armSwing: 0.8 },
      hurry: { stride: 1.1, armSwing: 1.3 },
      trudge: { stride: 0.8, armSwing: 0.4 },
      swagger: { armSwing: 1.5, elbows: 20 },
    },
    exercise: {
      mountainHold: 10,
      stepTouch: {
        lead: 0.4,
        lift: 0.05,
        beats: danceSteps([
          ["right", -0.25, 0],
          ["left", -0.25, 0],
          ["left", 0, 0],
          ["right", 0, 0],
        ]),
      },
      boxStep: {
        lead: 0.4,
        lift: 0.05,
        beats: danceSteps([
          ["left", 0, 0.25],
          ["right", 0.15, 0.25],
          ["left", 0.15, 0.25],
          ["right", 0.15, 0],
          ["left", 0, 0],
          ["right", 0, 0],
        ]),
      },
      bounce: { lead: 0.4, beats: dancePlanted(["right", "left", "right", "left"]) },
      sway: { lead: 0.4, beats: dancePlanted(["right", "left", "right", "left"]) },
      spin: {
        lead: 0.4,
        pivot: "left",
        beats: [
          { leave: "leave1", time: "beat1", side: "right", posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: { ...bothArms([0, 20, 0], 10), rightUpperLeg: [60, 0, 0], rightLowerLeg: [105, 0, 0], rightFoot: [19, 0, 0] } } },
          { leave: "leave2", time: "beat2", side: "right", posture: { yaw: 180, pitch: 0, roll: 0, lift: 0, joints: { ...bothArms([0, 20, 0], 10), rightUpperLeg: [60, 0, 0], rightLowerLeg: [105, 0, 0], rightFoot: [19, 0, 0] } } },
          { leave: "leave3", time: "beat3", side: "right", posture: { yaw: 360, pitch: 0, roll: 0, lift: 0, joints: { ...bothArms([0, 20, 0], 10), rightUpperLeg: [60, 0, 0], rightLowerLeg: [105, 0, 0], rightFoot: [19, 0, 0] } } },
          { leave: "leave4", time: "beat4", side: "right", posture: { yaw: 360, pitch: 0, roll: 0, lift: 0, joints: {} } },
        ],
      },
      underarmTurn: {
        lead: 0.4,
        pivot: "left",
        beats: [
          { leave: "leave1", time: "beat1", side: "right", posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: { rightUpperLeg: [60, 0, 0], rightLowerLeg: [105, 0, 0], rightFoot: [19, 0, 0], rightUpperArm: [155, 10, 0], rightLowerArm: [20, 0, 0] } } },
          { leave: "leave2", time: "beat2", side: "right", posture: { yaw: 180, pitch: 0, roll: 0, lift: 0, joints: { rightUpperLeg: [60, 0, 0], rightLowerLeg: [105, 0, 0], rightFoot: [19, 0, 0], rightUpperArm: [155, 10, 0], rightLowerArm: [20, 0, 0] } } },
          { leave: "leave3", time: "beat3", side: "right", posture: { yaw: 360, pitch: 0, roll: 0, lift: 0, joints: { rightUpperLeg: [60, 0, 0], rightLowerLeg: [105, 0, 0], rightFoot: [19, 0, 0], rightUpperArm: [155, 10, 0], rightLowerArm: [20, 0, 0] } } },
          { leave: "leave4", time: "beat4", side: "right", posture: { yaw: 360, pitch: 0, roll: 0, lift: 0, joints: {} } },
        ],
      },
    },
    floor: {
      lie: { supine: hipTransfer, prone: floorTransfer, lateralLeft: { ...floorTransfer, lead: "left" } },
      still: hipTransfer,
      supine: hipTransfer,
      turnSeconds: floorTransfer.stage,
      logRollSeconds: floorTransfer.stage,
      sitOnFloor: { transfer: hipTransfer, rise },
      sitCrossLegged: { transfer: hipTransfer, rise },
      sitSideways: { transfer: hipTransfer, rise },
      getUp: rise,
      forwardRoll: roll,
      backwardRoll: roll,
      roll,
      bed: {
        model: { location: LOCATION, height: 0.445, thickness: 0.2, mass: 40 },
        seed: 1,
        sit: { descent: 0.5, forward: 0.5, settle: 0.5 },
        lower: floorTransfer.stage,
        rise: floorTransfer.stage,
      },
    },
    gymnastics: {
      handstand: {
        foldSeconds: 0.75,
        invertSeconds: 0.75,
        folded: {
          pitch: 120,
          roll: 0,
          yaw: 0,
          lift: 0,
          joints: { leftUpperArm: [120, 0, 0], rightUpperArm: [120, 0, 0] },
        },
        inverted: {
          pitch: 180,
          roll: 0,
          yaw: 0,
          lift: 0,
          joints: { leftUpperArm: [180, 0, 0], rightUpperArm: [180, 0, 0] },
        },
      },
      tuck,
    },
  };
}
