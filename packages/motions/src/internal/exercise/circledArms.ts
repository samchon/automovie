import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { sided } from "../social-act/sided";
import { repeatedExercise } from "./repeatedExercise";

/**
 * Both arms held out to the sides draw circles: down, up in front, over the shoulder and
 * down behind.
 *
 * One repetition is one circle. The two shares keep the elbows nearly straight all the way
 * round on every body.
 *
 * @param props The count and the seconds. Without a pause the circles run on into each
 *   other.
 * @returns The set, on the clock of a {@link repeatedExercise}.
 */
export function circledArms(
  props: Omit<repeatedExercise.IProps, "move" | "side">,
): IAutoMovieMotionHumanPlay {
  const { count, pause, enter, release } = props;
  const play = repeatedExercise({
    ...props,
    side: "right",
    move: { lowers: "out", rest: "entered", effort: { pitch: 0, joints: {} } },
  });
  const arm = (
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartReachArm<string>["props"] => {
    const frame = circleFrame(side);
    return {
      side, shape: "flat", start: "start",
      stages: [
        {
          type: "goal", start: enter === undefined ? "start" : "eccentricStart1",
          goal: { effector: { type: "hand", side, surface: "middleTip" }, target: startOf(side), align: "frame" },
        },
        {
          type: "trace", frame, align: "frame",
          path: {
            type: "circle",
            radius: { shares: { upperArm: ROUND, forearm: ROUND, hand: ROUND } },
            // The frame's +Z points down. The circle leaves it toward the front on either side.
            start: 90, turns: (side === "left" ? 1 : -1) * (pause === 0 ? count : 1),
          },
          ...(pause === 0
            ? { start: "eccentricStart1", end: `top${count}` }
            : { start: "eccentricStart", end: "top" }),
        },
      ],
      ...(release === undefined ? {} : { back: "end" }),
    };
  };
  return {
    ...play,
    binding: {
      ...play.binding,
      groups: {
        arms: [
          AutoMovieMotionHumanReach.both({
            left: arm("left"),
            right: arm("right"),
          }),
        ],
      },
    },
  };
}
/** The share of the outstretched arm that goes sideways, and the share that swings round it. */
const OUT = 0.8;

const ROUND = 0.5;

/** The upright plane beside a shoulder: +Y out to the side, +Z down. */
function circleFrame(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
  return beside(side, 0);
}

/** The lowest point of the circle. */
function startOf(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
  return beside(side, ROUND);
}

function beside(
  side: AutoMovieHumanSide,
  below: number,
): IAutoMovieMotionFrameTarget {
  const from: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: sided("shoulder", side),
  };
  const out: number = side === "left" ? OUT : -OUT;
  return {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    x: { from, shares: { upperArm: out, forearm: out, hand: out } },
    y: {
      from,
      ...(below === 0 ? {} : { shares: { upperArm: -below, forearm: -below, hand: -below } }),
    },
    z: { from },
    facing: {
      y: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
      z: { x: 0, y: -1, z: 0 },
      exact: "y",
    },
  };
}
