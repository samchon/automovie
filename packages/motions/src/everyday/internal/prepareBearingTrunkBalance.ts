import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanSupportPatch } from "../../posture/internal/HumanSupportPatch";
import { prepareHumanTrunkBalance } from "./prepareHumanTrunkBalance";
import { humanSupportPatchFrame } from "../../posture/internal/humanSupportPatchFrame";

/*
 * Turn the lumbar subtree against the currently bearing contact patches without
 * moving the pelvis. The bearing contacts inside the balance window and the
 * trunk balance over them are prepared here, so a write only reads them.
 * Parameter body: The body.
 * Parameter window: The balance window; none leaves every posture as it is.
 * Parameter duration: The action's seconds.
 * Parameter contacts: The action's contact windows, shares of the action.
 * Returns: The primitive's write.
 */
export function prepareBearingTrunkBalance(
  body: IAutoMovieMotionHumanBody,
  window: IAutoMovieMotionHumanBalance.Window,
  duration: number,
  contacts: readonly IAutoMovieMotionHumanContactWindow[],
): IAutoMovieMotionHumanPrimitive["write"] {
  if (window === null)
    return (
      posture: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[0],
    ): ReturnType<IAutoMovieMotionHumanPrimitive["write"]> => posture;
  const bearing: IAutoMovieMotionHumanContactWindow[] = contacts.filter(
    (contact: IAutoMovieMotionHumanContactWindow): boolean =>
      contact.end * duration >= window.start &&
      contact.start * duration <= window.end &&
      contact.load !== 0 &&
      (HumanContactWindow.BEARING.includes(contact.kind) ||
        contact.load !== undefined),
  );
  const bones: AutoMovieHumanoidBone[] = bearing.map(
    (contact: IAutoMovieMotionHumanContactWindow): AutoMovieHumanoidBone =>
      humanSupportPatchFrame(body, contact).bone,
  );
  const trunk: ReturnType<typeof prepareHumanTrunkBalance> =
    prepareHumanTrunkBalance(body, {
      bones,
      points: (
        frames: Parameters<typeof HumanSupportPatch>[1],
        share: number,
      ): ReturnType<typeof HumanSupportPatch> =>
        bearing.flatMap(
          (
            contact: IAutoMovieMotionHumanContactWindow,
          ): ReturnType<typeof HumanSupportPatch> =>
            contact.start <= share && (share < contact.end || contact.end >= 1)
              ? HumanSupportPatch(body, frames, contact)
              : [],
        ),
    });
  const weightAt: (t: number) => number = HumanPhysics.prepareWeightAt(window);
  return (
    ...args: Parameters<IAutoMovieMotionHumanPrimitive["write"]>
  ): ReturnType<IAutoMovieMotionHumanPrimitive["write"]> => {
    const [posture, t, , projection] = args;
    const weight: number = weightAt(t);
    if (weight === 0) return posture;
    return trunk(posture, weight, projection, undefined, t / duration);
  };
}
