import type { IAutoMovieMotionHumanStageProp } from "@automovie/interface";
import type { IHumanStagePropBeatBeat } from "./IHumanStagePropBeatBeat";
import type { IHumanStagePropBeatPose } from "./IHumanStagePropBeatPose";

/**
 * A stage prop beat's own blocking: its fallback mark, its duration,
 * its trunk turn, whether the stance steps, and its silhouette sampled over the
 * beat's normalized span.
 * Parameter beat: The beat.
 * Returns: Its blocking.
 */
export function humanStagePropBeat(
  beat: IAutoMovieMotionHumanStageProp["beat"],
): IHumanStagePropBeatBeat {
  switch (beat) {
    case "figureEight":
      return FIGURE_EIGHT;
    case "overheadCircle":
      return OVERHEAD_CIRCLE;
    case "block":
      return BLOCK;
    case "yield":
      return YIELD;
    case "boss":
      return BOSS;
    case "rim":
      return RIM;
    case "offset":
      return OFFSET;
    case "linked":
      return LINKED;
  }
}

/**
 * A common carrier pose path for the rigid and linked prop comparison.
 */
function sampleOffsetDisplay(ratio: number): IHumanStagePropBeatPose {
  const lateral: number = Math.cos(Math.PI * ratio);
  return {
    grip: [0.2 * lateral, 0.26 - 0.34 * ratio, 0.46],
    axis: [0.3 * lateral, 0.76 - ratio, 1],
    roll: [0, 1, 0],
  };
}

/**
 * Presets for virtual screen blocking. Qiangshu's continuous circular
 * silhouettes and mobile footing inform the two display flourishes
 * (International Wushu Federation, Taolu). All coordinates and times are
 * authored animation values. The shield rows follow separate visual accents.
 */
const FIGURE_EIGHT: IHumanStagePropBeatBeat = {
  mark: "tip",
  duration: 1.8,
  turn: 12,
  advance: "step",
  sample: (ratio: number): IHumanStagePropBeatPose => {
    const angle: number = 2 * Math.PI * ratio;
    return {
      grip: [0.21 * Math.sin(angle), 0.13 * Math.sin(2 * angle) - 0.12, 0.48],
      axis: [0.7 * Math.sin(angle), 1, 0.55 * Math.cos(angle)],
      roll: [0, 0, 1],
    };
  },
};

const OVERHEAD_CIRCLE: IHumanStagePropBeatBeat = {
  mark: "tip",
  duration: 1.9,
  turn: 7,
  advance: "none",
  sample: (ratio: number): IHumanStagePropBeatPose => {
    const angle: number = 2 * Math.PI * ratio;
    return {
      grip: [0.2 * Math.cos(angle), 0.51, 0.36 + 0.12 * Math.sin(angle)],
      axis: [Math.cos(angle), 0.58, Math.sin(angle)],
      roll: [0, 1, 0],
    };
  },
};

const BLOCK: IHumanStagePropBeatBeat = {
  mark: "face",
  duration: 1.05,
  turn: -10,
  advance: "none",
  sample: (ratio: number): IHumanStagePropBeatPose => ({
    grip: [-0.18 * ratio, 0.02, 0.36 + 0.17 * ratio],
    axis: [-0.17 + 0.17 * ratio, 0, 1],
    roll: [0, 1, 0],
  }),
};

const YIELD: IHumanStagePropBeatBeat = {
  mark: "face",
  duration: 1.1,
  turn: 15,
  advance: "none",
  sample: (ratio: number): IHumanStagePropBeatPose => ({
    grip: [0.15 * ratio, -0.13 * ratio, 0.54 - 0.25 * ratio],
    axis: [0.25 * ratio, 0.14 * ratio, 1],
    roll: [0, 1, 0],
  }),
};

const BOSS: IHumanStagePropBeatBeat = {
  mark: "boss",
  duration: 1.05,
  turn: -8,
  advance: "step",
  sample: (ratio: number): IHumanStagePropBeatPose => ({
    grip: [-0.04, -0.11, 0.34 + 0.16 * ratio],
    axis: [0, 0.04, 1],
    roll: [0, 1, 0],
  }),
};

const RIM: IHumanStagePropBeatBeat = {
  mark: "rim",
  duration: 1.35,
  turn: -16,
  advance: "step",
  sample: (ratio: number): IHumanStagePropBeatPose => ({
    grip: [0.23 - 0.38 * ratio, -0.11 + 0.13 * ratio, 0.46],
    axis: [0.72 - 0.85 * ratio, 0.23, 1],
    roll: [0, 1, 0],
  }),
};

const OFFSET: IHumanStagePropBeatBeat = {
  mark: "face",
  duration: 1.3,
  turn: -8,
  advance: "none",
  sample: sampleOffsetDisplay,
};

const LINKED: IHumanStagePropBeatBeat = {
  mark: "link",
  duration: 1.3,
  turn: -8,
  advance: "none",
  sample: sampleOffsetDisplay,
};

export type { IHumanStagePropBeatVector } from "./IHumanStagePropBeatVector";

export type { IHumanStagePropBeatPose } from "./IHumanStagePropBeatPose";

export type { IHumanStagePropBeatBeat } from "./IHumanStagePropBeatBeat";
