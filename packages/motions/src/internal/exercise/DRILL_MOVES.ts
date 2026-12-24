import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { laidPlace } from "../gesture/laidPlace";
import { sided } from "../social-act/sided";
import type { IDrillMove } from "./IDrillMove";
import type { IExerciseMove } from "./IExerciseMove";
import { SQUATS } from "./SQUATS";
import { overhead } from "./shapes/overhead";
import { rangeShare } from "./shapes/rangeShare";

/** The working hand round the heel behind, from its outer edge. */
const ON_HEEL: IExerciseMove.Places = (side) => ({
  [side]: { surface: "grip", touch: true, at: footPlace(side) },
});

function footPlace(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: sided("footTop", side) },
    axes: "of",
    facing: {
      y: { x: 0, y: 1, z: 0 },
      z: { x: side === "left" ? -1 : 1, y: 0, z: 0 },
    },
  };
}

/** The other palm on the working elbow, drawing it across the chest. */
const ON_ELBOW: IExerciseMove.Places = (side) => {
  const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  return {
    [other]: {
      surface: "palm",
      touch: true,
      at: laidPlace(other, {
        region: sided("elbow", side),
        link: "chest",
        normal: { x: 0, y: 0, z: 1 },
        fingers: { x: 0, y: 1, z: 0 },
      }),
    },
  };
};

/** The drills of a warm-up and of standing yoga, stated for the right side. */
export const DRILL_MOVES = {
  squat: {
    effort: SQUATS.parallel.effort,
    instants: { leave: "lower", effort: "bottom", turn: "rise", home: "top" },
  },
  /** The thigh comes level with the shank hanging from it. */
  kneeRaise: {
    lifts: true,
    instants: { leave: "raise", effort: "top", turn: "lower", home: "stood" },
    effort: {
      pitch: 0,
      joints: { leftLowerLeg: { flexion: 0 }, rightUpperLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } },
    },
  },
  /** The heel is drawn up to the buttock under a thigh that stays beside the other. */
  quadStretch: {
    lifts: true,
    effort: {
      pitch: 0,
      joints: {
        leftLowerLeg: { flexion: 0 },
        rightUpperLeg: { flexion: rangeShare(-0.3), abduction: 0 },
        rightLowerLeg: { flexion: rangeShare(0.95) }, rightFoot: { flexion: rangeShare(-0.7) },
      },
    },
    hands: { effort: ON_HEEL },
  },
  /** The working arm goes over the head and the trunk bends away from it. */
  sideStretch: {
    effort: {
      pitch: 0,
      joints: {
        spine: { abduction: rangeShare(-0.6) }, chest: { abduction: rangeShare(-0.6) },
        rightUpperArm: { flexion: 0, abduction: 170 }, rightLowerArm: { flexion: 15 },
      },
    },
  },
  /** The straight working arm lies across the chest. */
  shoulderStretch: {
    effort: {
      pitch: 0,
      joints: { rightUpperArm: { flexion: 90, abduction: rangeShare(-0.9) }, rightLowerArm: { flexion: 5 } },
    },
    hands: { effort: ON_ELBOW },
  },
  /** The ear goes toward the working shoulder while both shoulders stay down. */
  neckStretch: {
    effort: {
      pitch: 0,
      joints: { neck: { abduction: rangeShare(0.7) }, head: { abduction: rangeShare(0.7) } },
    },
  },
  /** The sole stands on the inner thigh of the bearing leg, the arms overhead. */
  treePose: {
    lifts: true,
    sole: (side) => sided("thighInner", AutoMovieMotionHumanSide.other(side)),
    effort: {
      pitch: 0,
      joints: {
        leftLowerLeg: { flexion: 0 },
        // How far the hip and the knee bend follows from the sole on the thigh.
        rightUpperLeg: { abduction: rangeShare(0.9), twist: rangeShare(0.9) },
        ...overhead(5),
      },
    },
  },
} as const satisfies Readonly<Record<string, IDrillMove>>;
