import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanFaceAct } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";

/**
 * What the head, the trunk and the face do while the hands gesture: each comes
 * with the hands from the start of the window, is there from `reached` to `leave`
 * and is gone at its end.
 *
 * @param props The instants and whatever moves; a member left out adds nothing.
 * @returns The operations.
 */
export function besides(
  props: besides.IProps,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const { start = "start", end = "end", reached, leave, angles, lean, shift, face, priority, gaze } = props;
  const window = {
    start,
    end,
    rise: { start, end: reached },
    // An attitude kept to the end of the window has no way back.
    ...(leave === end ? {} : { fall: { start: leave, end } }),
  };
  return [
    ...(angles === undefined ? [] : [AutoMovieMotionHumanPose.add<string>({ ...window, angles })]),
    ...(lean === undefined ? [] : [AutoMovieMotionHumanTrunk.lean<string>({
      ...window,
      ...(typeof lean === "number"
        ? { toward: { type: "heading", azimuth: 0 }, angle: lean }
        : {
          toward: { type: "heading", azimuth: lean.azimuth }, angle: lean.degrees,
          ...(lean.back === undefined ? {} : { shift: -lean.back }),
        }),
      share: "hips",
    })]),
    ...(shift === undefined ? [] : [AutoMovieMotionHumanTrunk.lean<string>({
      ...window, toward: { type: "heading", azimuth: shift.azimuth },
      shift: "metres" in shift ? shift.metres : { shares: { hipHalfWidth: shift.hipHalfWidths } },
    })]),
    ...(face === undefined ? [] : [AutoMovieMotionHumanFaceAct.express<string>({
      target: face, intensity: 1, onset: start, hold: reached, offset: leave, end,
      ...(priority === undefined ? {} : { priority }),
    })]),
    ...(gaze === undefined ? [] : [AutoMovieMotionHumanLook.at<string>({
      target: gaze.target, recruit: gaze.recruit, start, end: leave,
    })]),
  ];
}

/** Companion types of {@link besides}. */
export namespace besides {
  /** The rest of the body in a gesture. Each member is still when absent. */
  export interface IBody {
    /** Clinical degrees added at each joint. */
    readonly angles?: IAutoMovieMotionHumanPose.Angles;

    /**
     * Degrees the trunk leans from the hips, above 0: ahead when a number, else along an
     * azimuth in degrees from the facing, positive to the performer's left. A lean back has
     * the azimuth 180. `back` is how many metres the hips go the other way over the feet;
     * they stay when it is absent.
     */
    readonly lean?: number | { readonly degrees: number; readonly azimuth: number; readonly back?: number };

    /**
     * How far the hips travel over the planted feet with the trunk upright, in half
     * widths of the performer's own hips or in metres, along an azimuth read like that of
     * `lean`.
     */
    readonly shift?: { readonly azimuth: number } & ({ readonly hipHalfWidths: number } | { readonly metres: number });

    /** The face at its fullest. */
    readonly face?: IAutoMovieExpressionRecipe;

    /** What is looked at, and the segments that may turn to it. */
    readonly gaze?: {
      readonly target: IAutoMovieMotionFrameTarget;
      readonly recruit: IAutoMovieMotionHumanGaze.Recruit;
    };
  }

  export interface IProps extends IBody {
    /** The instant everything sets in; the start of the action when absent. */
    start?: string;
    /** The instant everything is gone; the end of the action when absent. */
    end?: string;
    /** The tier of the face; `beat` when absent. */
    priority?: "base" | "beat";
    /** The instant everything is there. */
    reached: string;
    /**
     * The instant everything starts to go. When it is the end of the window, everything stays
     * to there; a face may do that only where the performance ends, since it has no way back.
     */
    leave: string;
  }
}
