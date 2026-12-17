import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";

/**
 * Level axes at a ball: +Z along the line it is sent on, +Y up and +X to the
 * left of the line. The line runs along the performer's heading without a
 * target.
 */
export function ballLine(
  ball: string,
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieMotionFrameTarget {
  const centre: IAutoMovieMotionFrameTarget = { type: "centre", entity: ball };
  return target === undefined
    ? {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        x: { from: centre },
        y: { from: centre },
        z: { from: centre },
      }
    : {
        type: "proportional",
        of: centre,
        axes: "heading",
        toward: AutoMovieMotionHumanFrame.of({ target }),
      };
}

/** The back of a ball at its centre's height, facing the striker along a line. */
export function ballBack(
  ball: string,
  line: IAutoMovieMotionFrameTarget,
  attitude: Pick<IAutoMovieMotionFrameTargetProportional, "facing" | "pitch">,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: line,
    z: { radii: { [ball]: -1 } },
    ...attitude,
  };
}

/** Send a struck ball along its line, or only touch it without a speed. */
export function sendBall<Instant extends string>(
  props: Pick<
    IAutoMovieMotionHumanPartCustodyStrike<Instant>["props"],
    "effector" | "time"
  > & {
    ball: string;
    line: IAutoMovieMotionFrameTarget;
    speed: number | undefined;
    lift: number | undefined;
  },
): IAutoMovieMotionHumanPartCustodyStrike<Instant>[] {
  const { ball, line, speed, lift = 0, effector, time }: typeof props = props;
  return speed === undefined
    ? []
    : [
        AutoMovieMotionHumanCustody.strike({
          prop: ball,
          effector,
          time,
          aim: {
            type: "velocity",
            velocity: { x: 0, y: lift, z: speed },
            frame: line,
          },
        }),
      ];
}
