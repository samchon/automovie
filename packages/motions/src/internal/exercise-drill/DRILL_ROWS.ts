import type { AutoMovieMotionHumanDrill } from "../../templates/activity/exercise/AutoMovieMotionHumanDrill";
import { STANDING_WORKOUT_BOTH_FEET } from "../workout-planning/standing-workout/STANDING_WORKOUT_BOTH_FEET";
import { STANDING_WORKOUT_REST } from "../workout-planning/standing-workout/STANDING_WORKOUT_REST";
import { standingWorkoutArms } from "../workout-planning/standing-workout/standingWorkoutArms";
import { standingWorkoutLegs } from "../workout-planning/standing-workout/standingWorkoutLegs";
import { standingWorkoutPitched } from "../workout-planning/standing-workout/standingWorkoutPitched";
import { standingWorkoutUpright } from "../workout-planning/standing-workout/standingWorkoutUpright";
import type { IDrillRow } from "./IDrillRow";

/**
 * The drill rows, each authored with its working limbs on the right
 * (provisional clinical angles and seconds, after ACSM's Guidelines for
 * Exercise Testing and Prescription, 11th ed.: static stretches held 10 to 30
 * s, moderate cadences of about two seconds a repetition).
 */
export const DRILL_ROWS: Readonly<Record<AutoMovieMotionHumanDrill.Kind, IDrillRow>> = {
  squat: {
    approach: 0.6,
    count: 5,
    first: standingWorkoutUpright(standingWorkoutArms([90, 5, 0], 5)),
    steps: [
      {
        leave: "lower",
        arrive: "bottom",
        seconds: 1.5,
        key: standingWorkoutPitched(30, -10, {
          ...standingWorkoutLegs(110, 115, 30),
          ...standingWorkoutArms([95, 5, 0], 5),
        }),
      },
      {
        leave: "rise",
        arrive: "top",
        seconds: 1.2,
        key: standingWorkoutUpright(standingWorkoutArms([90, 5, 0], 5)),
      },
    ],
    feet: STANDING_WORKOUT_BOTH_FEET,
    working: "foot",
  },
  kneeRaise: {
    approach: 0,
    count: 6,
    first: STANDING_WORKOUT_REST,
    steps: [
      {
        leave: "raise",
        arrive: "top",
        seconds: 0.5,
        key: standingWorkoutUpright({
          rightUpperLeg: [90, 0, 0],
          rightLowerLeg: [90, 0, 0],
        }),
      },
      {
        leave: "lower",
        arrive: "stood",
        seconds: 0.5,
        key: STANDING_WORKOUT_REST,
      },
    ],
    feet: ["left"],
    working: "foot",
  },
  quadStretch: {
    approach: 1.2,
    count: 1,
    first: standingWorkoutUpright({
      rightUpperLeg: [-5, 0, 0],
      rightLowerLeg: [135, 0, 0],
      rightFoot: [-30, 0, 0],
      rightUpperArm: [-30, 10, 0],
      rightLowerArm: [30, 0, 0],
    }),
    steps: [
      {
        leave: "hold",
        arrive: "held",
        seconds: 0,
        hold: 15,
        key: standingWorkoutUpright({
          rightUpperLeg: [-5, 0, 0],
          rightLowerLeg: [135, 0, 0],
          rightFoot: [-30, 0, 0],
          rightUpperArm: [-30, 10, 0],
          rightLowerArm: [30, 0, 0],
        }),
      },
    ],
    feet: ["left"],
    working: "foot",
  },
  sideStretch: {
    approach: 1.5,
    count: 1,
    first: standingWorkoutUpright({
      spine: [0, -15, 0],
      chest: [0, -10, 0],
      rightUpperArm: [170, 10, 0],
      rightLowerArm: [10, 0, 0],
    }),
    steps: [
      {
        leave: "hold",
        arrive: "held",
        seconds: 0,
        hold: 10,
        key: standingWorkoutUpright({
          spine: [0, -15, 0],
          chest: [0, -10, 0],
          rightUpperArm: [170, 10, 0],
          rightLowerArm: [10, 0, 0],
        }),
      },
    ],
    feet: STANDING_WORKOUT_BOTH_FEET,
    working: "hand",
  },
  shoulderStretch: {
    approach: 1.2,
    count: 1,
    first: standingWorkoutUpright({
      rightUpperArm: [90, -30, 0],
      rightLowerArm: [5, 0, 0],
      leftUpperArm: [60, 0, 0],
      leftLowerArm: [100, 0, 0],
    }),
    steps: [
      {
        leave: "hold",
        arrive: "held",
        seconds: 0,
        hold: 15,
        key: standingWorkoutUpright({
          rightUpperArm: [90, -30, 0],
          rightLowerArm: [5, 0, 0],
          leftUpperArm: [60, 0, 0],
          leftLowerArm: [100, 0, 0],
        }),
      },
    ],
    feet: STANDING_WORKOUT_BOTH_FEET,
    working: "hand",
  },
  neckStretch: {
    approach: 1,
    count: 1,
    first: standingWorkoutUpright({ neck: [0, 30, 0] }),
    steps: [
      {
        leave: "hold",
        arrive: "held",
        seconds: 0,
        hold: 15,
        key: standingWorkoutUpright({ neck: [0, 30, 0] }),
      },
    ],
    feet: STANDING_WORKOUT_BOTH_FEET,
    working: "hand",
  },
  treePose: {
    approach: 1.5,
    count: 1,
    first: standingWorkoutUpright({
      rightUpperLeg: [40, 50, 50],
      rightLowerLeg: [140, 0, 0],
      rightFoot: [-10, 0, 0],
      ...standingWorkoutArms([175, 5, 0], 5),
    }),
    steps: [
      {
        leave: "hold",
        arrive: "held",
        seconds: 0,
        hold: 10,
        key: standingWorkoutUpright({
          rightUpperLeg: [40, 50, 50],
          rightLowerLeg: [140, 0, 0],
          rightFoot: [-10, 0, 0],
          ...standingWorkoutArms([175, 5, 0], 5),
        }),
      },
    ],
    feet: ["left"],
    working: "foot",
  },
};
