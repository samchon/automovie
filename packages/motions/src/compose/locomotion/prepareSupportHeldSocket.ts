import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import type { ISupportPlanKey } from "./ISupportPlanKey";
import type { PrepareSupportHeldFramesSocket } from "./PrepareSupportHeldFramesSocket";
import type { SupportContactForm } from "../../internal/support-contacts/SupportContactForm";
import { prepareSupportContactForm } from "../../internal/support-contacts/prepareSupportContactForm";

/*
 * The sole socket each floor foot holds through its window: its ball, the point
 * a turning foot pivots on, unless at the key it is set down on the ball is off
 * the floor above a bearing heel (`HUMAN_FOOT_BEARING`), when its heel. A foot
 * whose stance turns the body over it rolls about that one point in every
 * interval of the window (`prepareSupportHeldFrames`), and the window declares
 * it (`IAutoMovieMotionHumanContactWindow.socket`), so the audits read the
 * point the foot holds: a heel swinging about a held ball as the body turns is
 * a pivot, not a slip (the staged clinch's 25 mm).
 * Parameter body: The body.
 * Returns: The held socket by contact, of the solved keys in time order; none for
 * a contact not on the floor.
 */
export function prepareSupportHeldSocket(
  body: IAutoMovieMotionHumanBody,
): (keys: readonly ISupportPlanKey[]) => PrepareSupportHeldFramesSocket {
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const left: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "left");
  const right: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "right");
  return (keys) => {
    const held: ("heel" | "ball" | undefined)[] = [];
    for (const key of keys) {
      // The key's floor feet first held here; the key's pose is resolved only
      // when it sets one down.
      const feet: readonly ISupportContactPlaced[] = key.contacts.filter(
        (contact: ISupportContactPlaced): boolean =>
          (contact.part === "leftFoot" || contact.part === "rightFoot") &&
          held[contact.identity] === undefined &&
          form(contact)(key.place(contact)).bearing !== undefined,
      );
      if (feet.length === 0) continue;
      const bones: IAutoMovieResolvedBones = bonesOf(resolve(key.posture).pose);
      for (const contact of feet) {
        const [heel, ball] = (
          contact.part === "leftFoot" ? left : right
        )(bones);
        if (held[contact.identity] === undefined)
          held[contact.identity] =
            ball!.point.y - heel!.point.y > HUMAN_FOOT_BEARING
              ? "heel"
              : "ball";
      }
    }
    return (contact) => held[contact.identity];
  };
}
