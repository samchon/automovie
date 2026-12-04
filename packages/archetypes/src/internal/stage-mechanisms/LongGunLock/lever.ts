import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * A lever action's lever and hammer: the `lever` loop under the grip swings
 * down and forward about the cross axis, and the `hammer` at the breech
 * follows it back to full cock (`follows`).
 * Parameter builder: The gun under construction.
 * Parameter d: The gun's dimensions.
 */
export function lever(builder: Builder, d: Drawn): void {
  const steel: ILeverSteel = { color: "#2c2f33" };
  const pull: number = d.lengthOfPull!;
  const breech: number = d.length! - d.barrel!;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    -ESTIMATES.lever.drop,
    pull + ESTIMATES.lever.ahead,
  );
  builder.rod(
    "lever",
    ESTIMATES.lever.radius,
    pivot,
    AutoMovieEngineVector3.create(
      0,
      -ESTIMATES.lever.depth,
      pivot.z - ESTIMATES.lever.loop,
    ),
    steel,
  );
  const hammer: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    ESTIMATES.lever.rise,
    breech - ESTIMATES.lever.back,
  );
  builder.rod(
    "hammer",
    ESTIMATES.lever.radius,
    hammer,
    AutoMovieEngineVector3.create(
      0,
      ESTIMATES.lever.spur,
      hammer.z + ESTIMATES.lever.lean,
    ),
    steel,
  );
  builder.affordance({
    id: "lever",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      pivot,
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: ESTIMATES.lever.swing,
    parts: ["lever"],
  });
  builder.affordance({
    id: "hammer",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      hammer,
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: ESTIMATES.lever.hammer,
    parts: ["hammer"],
    follows: {
      type: "ratio",
      id: "lever",
      ratio: ESTIMATES.lever.hammer / ESTIMATES.lever.swing,
    },
  });
}

interface ILeverSteel {
  color: string;
}
