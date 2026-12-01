import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { supportContactSame } from "./supportContact";
import type { ISupportPlanKey } from "./supportPlan";
import type { PrepareSupportHeldFramesSocket } from "./prepareSupportHeldFrames";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { ISupportContactForm } from "./supportContact";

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
 * Parameter keys: The solved keys in time order.
 * Returns: The held socket by contact; none for a contact not on the floor.
 */
export function supportHeldSocket(
  body: IAutoMovieMotionHumanBody,
  keys: readonly ISupportPlanKey[],
): PrepareSupportHeldFramesSocket {
  const form: (
    contact: IAutoMovieMotionHumanSupport.IContact,
    aimed: IAutoMovieVector3 | null,
  ) => ISupportContactForm = prepareSupportContactForm(body, false);
  const held: IHeld[] = [];
  function find(
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): IHeld | undefined {
    return held.find((one: IHeld): boolean =>
      supportContactSame(one.contact, contact),
    );
  }
  for (const key of keys) {
    // The key's floor feet first held here; the key's pose is resolved only
    // when it sets one down.
    const feet: IAutoMovieMotionHumanSupport.IContact[] = key.contacts.filter(
      (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
        (contact.part === "leftFoot" || contact.part === "rightFoot") &&
        find(contact) === undefined &&
        form(contact, key.place(contact)).bearing !== undefined,
    );
    if (feet.length === 0) continue;
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, key.posture).pose,
    );
    for (const contact of feet) {
      const side: AutoMovieHumanSide =
        contact.part === "leftFoot" ? "left" : "right";
      const sole: IAutoMovieMotionHumanFoot.ISocket[] = humanFootSockets(
        body,
        bones,
        side,
      );
      const heel: IAutoMovieMotionHumanFoot.ISocket = sole.find(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean => s.socket === "heel",
      )!;
      const ball: IAutoMovieMotionHumanFoot.ISocket = sole.find(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean => s.socket === "ball",
      )!;
      held.push({
        contact,
        socket:
          ball.point.y - heel.point.y > HUMAN_FOOT_BEARING ? "heel" : "ball",
      });
    }
  }
  return (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): "heel" | "ball" | undefined => find(contact)?.socket;
}

/*
 * A floor foot's contact and the sole socket it holds.
 */
interface IHeld {
  contact: IAutoMovieMotionHumanSupport.IContact;
  socket: "heel" | "ball";
}
