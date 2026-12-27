import type { IAutoMovieHumanPreparedSkin, IAutoMovieRigPose } from "@automovie/interface";

import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import { HUMAN_CAPTURE_TOUCHES } from "./HUMAN_CAPTURE_TOUCHES";
import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import type { IHumanCaptureStand } from "./IHumanCaptureStand";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";
import { prepareHumanCaptureStance } from "./prepareHumanCaptureStance";

/** A pose that the capture knows by name. */
export type HumanCapturePoseName = keyof typeof HUMAN_CAPTURE_STANCES | keyof typeof HUMAN_CAPTURE_TOUCHES;

/**
 * Prepare the poses of one person as actions with a face at rest: a named pose, a
 * stance or joint angles. The girdle of a shoulder follows a raised arm by the rig.
 *
 * A named pose is found once, so every group that shows it shares one placement.
 *
 * @param touching Gives the pose in which one place of this person lies on another.
 * @param relaxed How the person stands relaxed. Without it every limb hangs straight down.
 */
export function prepareHumanCapturePoses(
  { model }: Pick<IAutoMovieHumanPreparedSkin, "model">,
  touching: (touch: IHumanCaptureTouch) => readonly IAutoMovieRigPose.IValue[],
  relaxed?: IHumanCaptureStand,
): (pose: string | { readonly name: string; readonly stance: HumanCaptureStance } | IHumanCapturePoseEntry) => IHumanCaptureAction {
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance(model.rig!, relaxed);
  const actionOf = (name: string, values: readonly IAutoMovieRigPose.IValue[]): IHumanCaptureAction =>
    ({ name, pose: { root: null, values } });
  const found: Map<string, IHumanCaptureAction> = new Map();
  return (pose): IHumanCaptureAction => {
    if (typeof pose !== "string")
      return actionOf(pose.name, "stance" in pose ? stand(pose.stance) : pose.values);
    const name: string = pose;
    let action: IHumanCaptureAction | undefined = found.get(name);
    if (action === undefined) {
      const stances: Readonly<Record<string, HumanCaptureStance>> = HUMAN_CAPTURE_STANCES;
      const touches: Readonly<Record<string, IHumanCaptureTouch>> = HUMAN_CAPTURE_TOUCHES;
      const stance = Object.hasOwn(stances, name) ? stances[name] : undefined;
      const touch = Object.hasOwn(touches, name) ? touches[name] : undefined;
      if (stance === undefined && touch === undefined)
        throw new Error(`No pose is named ${name}. Name one of ${[...Object.keys(stances), ...Object.keys(touches)].join(", ")}.`);
      action = actionOf(name, stance ? stand(stance) : touching(touch!));
      found.set(name, action);
    }
    return action;
  };
}
