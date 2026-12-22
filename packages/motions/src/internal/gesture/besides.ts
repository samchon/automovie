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
 * with the hands from the start, is there from `reached` to `leave` and is gone
 * at the end.
 *
 * @param props The instants and whatever moves; a member left out adds nothing.
 * @returns The operations.
 */
export function besides(props: besides.IProps): readonly IAutoMovieMotionHumanOperand<string>[] {
  const { reached, leave, angles, lean, face, gaze } = props;
  const window = {
    start: "start",
    end: "end",
    rise: { start: "start", end: reached },
    // An attitude kept to the end of the action has no way back.
    ...(leave === "end" ? {} : { fall: { start: leave, end: "end" } }),
  };
  return [
    ...(angles === undefined ? [] : [AutoMovieMotionHumanPose.add<string>({ ...window, angles })]),
    ...(lean === undefined ? [] : [AutoMovieMotionHumanTrunk.lean<string>({
      ...window, toward: { type: "heading", azimuth: 0 }, angle: lean, share: "hips",
    })]),
    ...(face === undefined ? [] : [AutoMovieMotionHumanFaceAct.express<string>({
      target: face, intensity: 1, onset: "start", hold: reached, offset: leave, end: "end",
    })]),
    ...(gaze === undefined ? [] : [AutoMovieMotionHumanLook.at<string>({
      target: gaze.target, recruit: gaze.recruit, start: "start", end: leave,
    })]),
  ];
}

/** Companion types of {@link besides}. */
export namespace besides {
  /** The rest of the body in a gesture. Each member is still when absent. */
  export interface IBody {
    /** Clinical degrees added at each joint. */
    readonly angles?: IAutoMovieMotionHumanPose.Angles;

    /** Degrees the trunk leans ahead from the hips. */
    readonly lean?: number;

    /** The face at its fullest. */
    readonly face?: IAutoMovieExpressionRecipe;

    /** What is looked at, and the segments that may turn to it. */
    readonly gaze?: {
      readonly target: IAutoMovieMotionFrameTarget;
      readonly recruit: IAutoMovieMotionHumanGaze.Recruit;
    };
  }

  export interface IProps extends IBody {
    /** The instant everything is there. */
    reached: string;
    /** The instant everything starts to go. */
    leave: string;
  }
}
