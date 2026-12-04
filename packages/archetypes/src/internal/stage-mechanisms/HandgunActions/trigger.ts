import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * The trigger's part, its face at the read reach from the backstrap and
 * `ESTIMATES.trigger.drop` below the grip's top.
 * Parameter builder: The handgun under construction.
 * Parameter d: The handgun's dimensions.
 * Parameter grip: The grip's top.
 */
export function trigger(builder: Builder, d: Drawn, grip: number): void {
  const t: typeof ESTIMATES.trigger = ESTIMATES.trigger;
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
