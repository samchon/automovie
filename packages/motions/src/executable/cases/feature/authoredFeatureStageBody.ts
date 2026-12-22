import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { AutoMovieMotionHumanDrill } from "../../../templates/activity/exercise/AutoMovieMotionHumanDrill";
import type { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import type { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

type Triple = readonly [number, number, number];
type Joints = Partial<Record<AutoMovieHumanoidBone, Triple>>;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/authoredFeatureStageBody.ts",
  line: 17,
  column: 7,
};

function bothArms(shoulder: Triple, elbow: number): Joints {
  return {
    leftUpperArm: shoulder,
    rightUpperArm: shoulder,
    leftLowerArm: [elbow, 0, 0],
    rightLowerArm: [elbow, 0, 0],
  };
}

function bothLegs(hip: number, knee: number, ankle: number): Joints {
  return {
    leftUpperLeg: [hip, 0, 0],
    rightUpperLeg: [hip, 0, 0],
    leftLowerLeg: [knee, 0, 0],
    rightLowerLeg: [knee, 0, 0],
    leftFoot: [ankle, 0, 0],
    rightFoot: [ankle, 0, 0],
  };
}

function mirrorBone(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  if (bone.startsWith("left")) return `right${bone.slice(4)}` as AutoMovieHumanoidBone;
  if (bone.startsWith("right")) return `left${bone.slice(5)}` as AutoMovieHumanoidBone;
  return bone;
}

function mirrorShape(shape: IAutoMovieMotionHumanPose.IBodyShape): IAutoMovieMotionHumanPose.IBodyShape {
  const joints: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {};
  for (const [bone, value] of Object.entries(shape.joints) as [AutoMovieHumanoidBone, Triple][]) {
    const mirrored = mirrorBone(bone);
    joints[mirrored] =
      mirrored === bone ? [value[0], -value[1], -value[2]] : value;
  }
  return { ...shape, joints };
}

function drillRow(
  effort: IAutoMovieMotionHumanPose.IBodyShape,
  times: { enter: number; reach: number; hold?: number; return: number; release: number },
): Record<
  AutoMovieHumanSide,
  Omit<AutoMovieMotionHumanDrill.IDrill, "kind" | "side" | "count" | "hold"> & { hold?: number }
> {
  return {
    right: { effort, ...times },
    left: { effort: mirrorShape(effort), ...times },
  };
}

function workoutRow(
  effort: IAutoMovieMotionHumanPose.IBodyShape,
  rest: IAutoMovieMotionHumanPose.IBodyShape | "entered" = "entered",
  tempo = { eccentricDuration: 0.9, bottomPauseDuration: 0.2, concentricDuration: 0.9 },
  lifts?: AutoMovieHumanSide,
): Omit<AutoMovieMotionHumanWorkout.IStanding, "kind" | "count"> {
  return {
    tempo,
    pause: 0.3,
    effort,
    rest,
    ...(lifts === undefined ? {} : { lifts }),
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
 * Authored gait, drill, exercise, floor and gymnastics stage inputs for the
 * feature case suite, drawn from the gallery scenes and study tables.
 */
export function authoredFeatureStageBody(): Pick<
  listMotionFeatureFamilies.IStaging,
  "gait" | "drill" | "exercise" | "floor" | "gymnastics"
> {
  const squatEffort: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: 30,
    joints: { ...bothLegs(110, 115, 30), ...bothArms([95, 5, 0], 5) },
  };
  const squatRack: Joints = bothArms([15, 65, 0], 115);
  const frontRack: Joints = bothArms([85, 10, 0], 130);
  const gobletRack: Joints = bothArms([35, 10, 0], 120);
  const bentRow: Joints = { ...bothLegs(70, 20, 10) };
  const blockChamber: IAutoMovieMotionHumanPose.IBodyShape = {
    joints: bothArms([-10, 5, 0], 90),
  };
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
    drill: {
      squat: drillRow(squatEffort, { enter: 0.6, reach: 1.5, hold: 0.2, return: 1.2, release: 0.6 }),
      kneeRaise: drillRow(
        { joints: { rightUpperLeg: [90, 0, 0], rightLowerLeg: [90, 0, 0] } },
        { enter: 0.3, reach: 0.5, hold: 0.2, return: 0.5, release: 0.3 },
      ),
      quadStretch: drillRow(
        {
          joints: {
            rightUpperLeg: [-5, 0, 0],
            rightLowerLeg: [135, 0, 0],
            rightFoot: [-30, 0, 0],
            rightUpperArm: [-30, 10, 0],
            rightLowerArm: [30, 0, 0],
          },
        },
        { enter: 0.4, reach: 0.8, return: 0.8, release: 0.4 },
      ),
      sideStretch: drillRow(
        {
          joints: {
            spine: [0, -15, 0],
            chest: [0, -10, 0],
            rightUpperArm: [170, 10, -50],
            rightLowerArm: [10, 0, 0],
          },
        },
        { enter: 0.4, reach: 1.1, return: 1.1, release: 0.4 },
      ),
      shoulderStretch: drillRow(
        {
          joints: {
            rightUpperArm: [90, -30, 0],
            rightLowerArm: [5, 0, 0],
            leftUpperArm: [60, 0, 0],
            leftLowerArm: [100, 0, 0],
          },
        },
        { enter: 0.4, reach: 0.8, return: 0.8, release: 0.4 },
      ),
      neckStretch: drillRow(
        { joints: { neck: [0, 30, 0] } },
        { enter: 0.3, reach: 0.7, return: 0.7, release: 0.3 },
      ),
      treePose: drillRow(
        {
          joints: {
            rightUpperLeg: [40, 50, 50],
            rightLowerLeg: [140, 0, 0],
            rightFoot: [-10, 0, 0],
            ...bothArms([175, 5, 0], 5),
          },
        },
        { enter: 0.5, reach: 1, return: 1, release: 0.5 },
      ),
    },
    exercise: {
      mountainHold: 10,
      squat: workoutRow(
        squatEffort,
        { joints: bothArms([90, 5, 0], 5) },
        { eccentricDuration: 1.5, bottomPauseDuration: 0.2, concentricDuration: 1.2 },
      ),
      lunge: {
        ...workoutRow(
          {
            pitch: 10,
            joints: {
              rightUpperLeg: [90, 0, 0],
              rightLowerLeg: [90, 0, 0],
              leftUpperLeg: [-10, 0, 0],
              leftLowerLeg: [90, 0, 0],
              leftFoot: [25, 0, 0],
            },
          },
          "entered",
          { eccentricDuration: 1.2, bottomPauseDuration: 0.2, concentricDuration: 1 },
        ),
        side: "right",
        lift: 0.06,
        step: {
          left: {
            type: "proportional",
            of: { type: "site", site: "soleLeft" },
            axes: "heading",
            z: { shares: { thigh: 1 } },
          },
          right: {
            type: "proportional",
            of: { type: "site", site: "soleRight" },
            axes: "heading",
            z: { shares: { thigh: 1 } },
          },
        },
      },
      lungeTwist: {
        ...workoutRow(
          {
            pitch: 10,
            joints: {
              rightUpperLeg: [90, 0, 0],
              rightLowerLeg: [90, 0, 0],
              leftUpperLeg: [-10, 0, 0],
              leftLowerLeg: [90, 0, 0],
              leftFoot: [25, 0, 0],
              spine: [0, 0, -20],
              chest: [0, 0, -20],
              ...bothArms([90, 0, 0], 5),
            },
          },
          "entered",
          { eccentricDuration: 1.2, bottomPauseDuration: 0.4, concentricDuration: 1 },
        ),
        side: "right",
        alternate: true,
        lift: 0.06,
        step: {
          left: {
            type: "proportional",
            of: { type: "site", site: "soleLeft" },
            axes: "heading",
            z: { shares: { thigh: 1 } },
          },
          right: {
            type: "proportional",
            of: { type: "site", site: "soleRight" },
            axes: "heading",
            z: { shares: { thigh: 1 } },
          },
        },
      },
      splitSquat: {
        ...workoutRow(
          {
            pitch: 10,
            joints: {
              rightUpperLeg: [90, 0, 0],
              rightLowerLeg: [90, 0, 0],
              leftUpperLeg: [-10, 0, 0],
              leftLowerLeg: [90, 0, 0],
              leftFoot: [25, 0, 0],
            },
          },
          "entered",
          { eccentricDuration: 1.2, bottomPauseDuration: 0.2, concentricDuration: 1 },
        ),
        side: "right",
        enter: 0.6,
        release: 0.6,
        lift: 0.06,
        step: {
          type: "proportional",
          of: { type: "site", site: "soleRight" },
          axes: "heading",
          z: { shares: { thigh: 1 } },
        },
      },
      highKnees: {
        ...workoutRow(
          {
            joints: {
              rightUpperLeg: [95, 0, 0],
              rightLowerLeg: [95, 0, 0],
              leftUpperArm: [45, 15, 0],
              leftLowerArm: [85, 0, 0],
              rightUpperArm: [-25, 15, 0],
              rightLowerArm: [85, 0, 0],
            },
          },
          "entered",
          { eccentricDuration: 0.35, bottomPauseDuration: 0, concentricDuration: 0.35 },
        ),
        side: "right",
      },
      buttKicks: {
        ...workoutRow(
          {
            joints: {
              rightUpperLeg: [10, 0, 0],
              rightLowerLeg: [130, 0, 0],
              leftUpperArm: [35, 15, 0],
              leftLowerArm: [85, 0, 0],
              rightUpperArm: [-25, 15, 0],
              rightLowerArm: [85, 0, 0],
            },
          },
          "entered",
          { eccentricDuration: 0.3, bottomPauseDuration: 0, concentricDuration: 0.3 },
        ),
        side: "right",
      },
      jumpingJack: {
        ...workoutRow(
          {
            joints: {
              ...bothArms([0, 145, 0], 15),
              leftUpperLeg: [30, 15, 0],
              rightUpperLeg: [30, 15, 0],
              leftLowerLeg: [60, 0, 0],
              rightLowerLeg: [60, 0, 0],
              leftFoot: [30, 0, 0],
              rightFoot: [30, 0, 0],
            },
          },
          { joints: { ...bothArms([0, 24, 0], 10), ...bothLegs(3, 6, 3) } },
          { eccentricDuration: 0.1, bottomPauseDuration: 0.7, concentricDuration: 0.1 },
        ),
        pause: 0.7,
        enter: 0.7,
        flight: 0.1,
        bounce: 0.7,
        dip: { joints: { ...bothArms([0, 24, 0], 10), ...bothLegs(28, 60, 32) } },
        widePose: {
          joints: {
            ...bothArms([0, 145, 0], 15),
            leftUpperLeg: [3, 15, 0],
            rightUpperLeg: [3, 15, 0],
            leftLowerLeg: [6, 0, 0],
            rightLowerLeg: [6, 0, 0],
            leftFoot: [3, 0, 0],
            rightFoot: [3, 0, 0],
          },
        },
        wide: {
          left: {
            type: "proportional",
            of: { type: "site", site: "soleLeft" },
            axes: "heading",
            x: { shares: { shoulderHalfWidth: 0.8 } },
          },
          right: {
            type: "proportional",
            of: { type: "site", site: "soleRight" },
            axes: "heading",
            x: { shares: { shoulderHalfWidth: -0.8 } },
          },
        },
      },
      rows: {
        arabesque: workoutRow(
          { pitch: 25, joints: { rightUpperLeg: [-45, 0, 0], ...bothArms([90, 20, 0], 5) } },
          "entered",
          undefined,
          "right",
        ),
        armCircles: workoutRow(
          { joints: bothArms([175, 5, -50], 3) },
          { joints: bothArms([0, 5, 0], 3) },
        ),
        backSquat: workoutRow(
          { pitch: 35, joints: { ...bothLegs(120, 115, 30), ...squatRack } },
          { joints: squatRack },
        ),
        bentOverRow: workoutRow(
          { pitch: 60, joints: { ...bentRow, ...bothArms([15, 10, 0], 110) } },
          { pitch: 60, joints: { ...bentRow, ...bothArms([60, 0, 0], 3) } },
        ),
        calfRaise: {
          ...workoutRow({
            joints: {
              leftFoot: [-30, 0, 0],
              rightFoot: [-30, 0, 0],
              leftToes: [30, 0, 0],
              rightToes: [30, 0, 0],
            },
          }),
          bears: "ball",
        },
        chestStretch: workoutRow({ joints: bothArms([-30, 25, 0], 15) }),
        closedHold: workoutRow({ joints: bothArms([65, -20, 0], 90) }),
        curl: workoutRow(
          { joints: bothArms([0, 5, 0], 140) },
          { joints: bothArms([0, 5, 0], 5) },
        ),
        deadlift: workoutRow({
          pitch: 70,
          joints: { ...bothLegs(120, 75, 25), ...bothArms([70, 5, 0], 3) },
        }),
        frontRaise: workoutRow(
          { joints: bothArms([88, 3, 0], 5) },
          { joints: bothArms([0, 3, 0], 5) },
        ),
        frontSquat: workoutRow(
          { pitch: 20, joints: { ...bothLegs(105, 120, 35), ...frontRack } },
          { joints: frontRack },
        ),
        gobletSquat: workoutRow(
          { pitch: 25, joints: { ...bothLegs(112, 120, 33), ...gobletRack } },
          { joints: gobletRack },
        ),
        goodMorning: workoutRow(
          { pitch: 65, joints: { ...bothLegs(75, 15, 5), ...squatRack } },
          { joints: squatRack },
        ),
        kettlebellSwing: workoutRow(
          { pitch: -3, joints: { ...bothLegs(-3, 0, 0), ...bothArms([87, 0, 0], 3) } },
          { pitch: 50, joints: { ...bothLegs(70, 30, 10), ...bothArms([25, 0, 0], 3) } },
        ),
        lateralRaise: workoutRow(
          { joints: bothArms([0, 88, 0], 10) },
          { joints: bothArms([0, 8, 0], 10) },
        ),
        legSwings: workoutRow(
          { joints: { rightUpperLeg: [60, 0, 0], rightLowerLeg: [5, 0, 0] } },
          "entered",
          undefined,
          "right",
        ),
        lowBlock: workoutRow(
          {
            joints: {
              ...bothArms([-10, 5, 0], 90),
              rightUpperArm: [30, 10, 0],
              rightLowerArm: [10, 0, 0],
            },
          },
          blockChamber,
        ),
        overheadPress: workoutRow(
          { joints: bothArms([178, 0, -50], 3) },
          { joints: bothArms([70, 20, 0], 140) },
        ),
        powerClean: workoutRow(
          { pitch: 10, joints: { ...bothLegs(47, 55, 18), ...frontRack } },
          { pitch: 65, joints: { ...bothLegs(110, 80, 25), ...bothArms([65, 5, 0], 3) } },
        ),
        risingBlock: workoutRow(
          {
            joints: {
              ...bothArms([-10, 5, 0], 90),
              rightUpperArm: [100, 30, 0],
              rightLowerArm: [100, 0, 0],
            },
          },
          blockChamber,
        ),
        romanianDeadlift: workoutRow(
          { pitch: 60, joints: { ...bothLegs(70, 15, 5), ...bothArms([60, 0, 0], 3) } },
          { joints: bothArms([0, 5, 0], 3) },
        ),
        shrug: workoutRow(
          {
            joints: {
              leftLowerArm: [5, 0, 0],
              rightLowerArm: [5, 0, 0],
              leftShoulder: [0, 20, 0],
              rightShoulder: [0, 20, 0],
            },
          },
          { joints: { leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0] } },
        ),
        snatch: workoutRow(
          { pitch: 15, joints: { ...bothLegs(98, 115, 32), ...bothArms([165, 30, -50], 3) } },
          { joints: bothArms([172, 30, -50], 3) },
        ),
        streetRock: workoutRow(
          { joints: { ...bothLegs(5, 8, 4), chest: [0, 0, -15], spine: [0, 0, -5], neck: [-5, 0, 0] } },
          { joints: { ...bothLegs(15, 25, 12), chest: [5, 0, 15], spine: [5, 0, 5], neck: [10, 0, 0] } },
        ),
        tricepsExtension: workoutRow(
          { joints: bothArms([172, 0, -50], 5) },
          { joints: bothArms([172, 0, -50], 135) },
        ),
        tricepsStretch: workoutRow({
          joints: { rightUpperArm: [170, 10, -50], rightLowerArm: [130, 0, 0] },
        }),
      },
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
