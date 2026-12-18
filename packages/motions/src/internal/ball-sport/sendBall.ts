import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPartCustodyStrike,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";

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
