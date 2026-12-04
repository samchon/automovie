import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareHumanGazeAim } from "../../internal/gaze/prepareHumanGazeAim";

/*
 * The eyes and the head brought toward a target by a weight: the gaze
 * primitive, on the head channel only.
 *
 * The split between eyes and head and the exact solution of each eye belong to
 * humanGazeAim; this primitive gives it the target as a frame of the
 * action and a weight, and claims the head channel only. The trunk's share of a
 * far gaze is the trunk channel's to write, so a gaze here never recruits it,
 * and a target too far to the side stays visibly short. Re-exported as
 * `AutoMovieMotionHumanGaze.lookPrimitive`, apart from the family's own `look`
 * law.
 * Parameter props: The body, the target, the window and the weight.
 * Returns: The primitive, on the head.
 */
export function lookPrimitive(
  props: IAutoMovieMotionHumanGaze.ILook,
): IAutoMovieMotionHumanPrimitive {
  const { body, recruit } = props;
  const aim: ReturnType<typeof prepareHumanGazeAim> = prepareHumanGazeAim(
    body,
    recruit,
  );

  // Eyes recruited alone leave the neck and the head where the posture holds
  // them: the head's weight is what moves them toward the cervical split even
  // at no share (`humanGazeAim`), and a standing neck need not lie on that
  // split's stack.
  const still: boolean = recruit === "eyes";
  return {
    channels: ["head"],
    start: props.start,
    end: props.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      _before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): IAutoMovieMotionHumanPosture => {
      const w: number = Math.min(1, Math.max(0, props.weight(t)));
      return aim(posture, props.target(posture, t), {
        eyes: w,
        head: still ? 0 : w,
        trunk: 0,
      });
    },
  };
}
