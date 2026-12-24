import type { IAutoMovieHumanPreparedSkin, IAutoMovieJointPose } from "@automovie/interface";

import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import { HUMAN_CAPTURE_TOUCHES } from "./HUMAN_CAPTURE_TOUCHES";
import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";
import { prepareHumanCapturePose } from "./prepareHumanCapturePose";
import { prepareHumanCaptureStance } from "./prepareHumanCaptureStance";

/** A pose that the capture knows by name. */
export type HumanCapturePoseName = keyof typeof HUMAN_CAPTURE_STANCES | keyof typeof HUMAN_CAPTURE_TOUCHES;

/**
 * Prepare the poses of one person as actions with a face at rest: a named pose, a
 * stance or joint angles.
 *
 * A named pose is found once, so every group that shows it shares one placement.
 *
 * @param touching Gives the pose in which one place of this person lies on another.
 */
export function prepareHumanCapturePoses(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jointAxes" | "restFrames">,
  touching: (touch: IHumanCaptureTouch) => IAutoMovieJointPose[],
): (pose: string | { readonly name: string; readonly stance: HumanCaptureStance } | IHumanCapturePoseEntry) => IHumanCaptureAction {
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance(prepared.skeleton);
  const poseOf: ReturnType<typeof prepareHumanCapturePose> = prepareHumanCapturePose(prepared);
  const found: Map<string, IHumanCaptureAction> = new Map();
  return (pose): IHumanCaptureAction => {
    if (typeof pose !== "string") return {
      name: pose.name,
      sample: { pose: poseOf("stance" in pose ? stand(pose.stance) : pose.joints), expression: null },
    };
    const name: string = pose;
    let action: IHumanCaptureAction | undefined = found.get(name);
    if (action === undefined) {
      const stances: Readonly<Record<string, HumanCaptureStance>> = HUMAN_CAPTURE_STANCES;
      const touches: Readonly<Record<string, IHumanCaptureTouch>> = HUMAN_CAPTURE_TOUCHES;
      const stance: HumanCaptureStance | undefined = stances[name];
      const touch: IHumanCaptureTouch | undefined = touches[name];
      if (stance === undefined && touch === undefined)
        throw new Error(`No pose is named ${name}. Name one of ${[...Object.keys(stances), ...Object.keys(touches)].join(", ")}.`);
      action = {
        name, sample: { pose: poseOf(stance ? stand(stance) : touching(touch!)), expression: null },
      };
      found.set(name, action);
    }
    return action;
  };
}
