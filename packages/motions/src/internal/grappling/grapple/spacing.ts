import type { IAutoMovieMotionHumanGrapple, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { keys as grappleStancesKeys } from "../../floor-support/recovery/grapple-stances/keys";
import { seconds as grappleStancesSeconds } from "../../floor-support/recovery/grapple-stances/seconds";
import { prepareHead as grappleFrontPrepareHead } from "../grapple-front/prepareHead";
import { prepareChest as grappleFrontPrepareChest } from "../grapple-front/prepareChest";

/**
 * The least distance between two partners' marks at which their heads and
 * chests cannot meet when both lean into the scene's entry stance: each
 * body's head and chest fronts stand forward of its hips by the stance's
 * trunk pitch about the hip over their heights above it, plus the head's
 * radius or half the chest's depth, and the two partners' farther fronts meet
 * at their sum. A staged scene's marks derived from it suit both bodies,
 * where a fixed spacing let the leaning heads overlap (the MMA reset's 4.3
 * cm).
 * Parameter kind: The scene.
 * Parameter initiator: The initiating body.
 * Parameter receiver: The receiving body.
 * Returns: Metres between the two marks along the initiator's facing.
 */
export function spacing(
  kind: IAutoMovieMotionHumanGrapple.Kind,
  initiator: IAutoMovieMotionHumanBody,
  receiver: IAutoMovieMotionHumanBody,
): number {
  function front(
    role: IAutoMovieMotionHumanGrapple.Role,
    body: IAutoMovieMotionHumanBody,
  ): number {
    const lean: number =
      grappleStancesKeys(
          { kind, role, partner: role },
          grappleStancesSeconds(kind),
          body,
          role === "initiator" ? receiver : initiator,
        )
        .find(
          (stance: ReturnType<typeof grappleStancesKeys>[number]): boolean =>
            stance.event === "entry",
        )?.prefer?.pitch ?? 0;
    return Math.max(
      grappleFrontPrepareHead(body)(lean),
      grappleFrontPrepareChest(body)(lean),
    );
  }
  return front("initiator", initiator) + front("receiver", receiver);
}
