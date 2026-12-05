import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { HandgunActionsBuilder } from "./HandgunActionsBuilder";
import type { HandgunActionsDrawn } from "./HandgunActionsDrawn";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";

/**
 * The contacts of the hand that holds a handgun: the `grip` taken from behind
 * over its whole height, and the `trigger`'s face at its read reach from the
 * backstrap, `ESTIMATES.trigger.drop` below the grip's top.
 * Parameter builder: The handgun under construction.
 * Parameter d: The handgun's dimensions.
 * Parameter grip: The grip's top.
 */
export function gripHandgunActions(
  builder: HandgunActionsBuilder,
  d: HandgunActionsDrawn,
  grip: number,
): void {
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, grip / 2, d.gripDepth! / 2),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: d.gripDepth!,
    length: grip,
  });
  builder.affordance({
    id: "trigger",
    kind: "trigger",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        grip - HANDGUN_ACTIONS_ESTIMATES.trigger.drop,
        d.triggerReach!,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: d.triggerTravel!,
    parts: ["trigger"],
  });
}
