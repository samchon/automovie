import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { HandgunActionsBuilder } from "./HandgunActionsBuilder";
import type { HandgunActionsDrawn } from "./HandgunActionsDrawn";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";

/**
 * The trigger's part, its face at the read reach from the backstrap and
 * `ESTIMATES.trigger.drop` below the grip's top.
 * Parameter builder: The handgun under construction.
 * Parameter d: The handgun's dimensions.
 * Parameter grip: The grip's top.
 */
export function triggerHandgunActions(builder: HandgunActionsBuilder, d: HandgunActionsDrawn, grip: number): void {
  const t: typeof HANDGUN_ACTIONS_ESTIMATES.trigger = HANDGUN_ACTIONS_ESTIMATES.trigger;
  builder.box(
    "trigger",
    AutoMovieEngineVector3.create(t.width, t.height, t.depth),
    AutoMovieEngineVector3.create(
      0,
      grip - t.drop,
      d.triggerReach! - t.depth / 2,
    ),
    { color: "#55595f" },
  );
}
