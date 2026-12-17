import { AutoMovieCoreVector3 } from "@automovie/core";

import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";
import type { HandgunActionsBuilder } from "./HandgunActionsBuilder";
import type { HandgunActionsDrawn } from "./HandgunActionsDrawn";

/**
 * The trigger's part, its face at the read reach from the backstrap and
 * `ESTIMATES.trigger.drop` below the grip's top.
 *
 * @param builder The handgun under construction.
 * @param d The handgun's dimensions.
 * @param grip The grip's top.
 */
export function triggerHandgunActions(
  builder: HandgunActionsBuilder,
  d: HandgunActionsDrawn,
  grip: number,
): void {
  const t: typeof HANDGUN_ACTIONS_ESTIMATES.trigger = HANDGUN_ACTIONS_ESTIMATES.trigger;
  builder.box(
    "trigger",
    AutoMovieCoreVector3.create(t.width, t.height, t.depth),
    AutoMovieCoreVector3.create(
      0,
      grip - t.drop,
      d.triggerReach! - t.depth / 2,
    ),
    { color: "#55595f" },
  );
}
