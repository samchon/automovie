import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";

/**
 * A side drum standing on its bottom head: the shell as one cylinder of the
 * drawn diameter and depth.
 *
 * `head` is the batter head on top, the surface the sticks strike; `sling`
 * the hook on the shell's side at its top edge, where a sling or a carrier
 * holds it.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function sideDrum(builder: Builder, d: Drawn): void {
  const radius: number = d.diameter! / 2;
  const depth: number = d.depth!;
  builder.rod(
    "shell",
    radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, depth, 0),
    {
      color: "#a3262d",
    },
  );
  builder.affordance({
    id: "head",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, depth, 0),
    ),
    extent: null,
    width: 2 * radius,
    depth: 2 * radius,
  });
  builder.affordance({
    id: "sling",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(radius, depth, 0),
    ),
    extent: null,
  });
}
