import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { LONG_GUN_LOCK_ESTIMATES } from "./LONG_GUN_LOCK_ESTIMATES";
import type { LongGunLockBuilder } from "./LongGunLockBuilder";
import type { LongGunLockDrawn } from "./LongGunLockDrawn";

/**
 * A lever action's lever and hammer: the `lever` loop under the grip swings
 * down and forward about the cross axis, and the `hammer` at the breech
 * follows it back to full cock (`follows`).
 *
 * @param builder The gun under construction.
 * @param d The gun's dimensions.
 */
export function leverLongGunLock(builder: LongGunLockBuilder, d: LongGunLockDrawn): void {
  const steel: IArchetypeBuilderTypesOptions = { color: "#2c2f33" };
  const pull: number = d.lengthOfPull!;
  const breech: number = d.length! - d.barrel!;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    -LONG_GUN_LOCK_ESTIMATES.lever.drop,
    pull + LONG_GUN_LOCK_ESTIMATES.lever.ahead,
  );
  builder.rod(
    "lever",
    LONG_GUN_LOCK_ESTIMATES.lever.radius,
    pivot,
    AutoMovieEngineVector3.create(
      0,
      -LONG_GUN_LOCK_ESTIMATES.lever.depth,
      pivot.z - LONG_GUN_LOCK_ESTIMATES.lever.loop,
    ),
    steel,
  );
  const hammer: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    LONG_GUN_LOCK_ESTIMATES.lever.rise,
    breech - LONG_GUN_LOCK_ESTIMATES.lever.back,
  );
  builder.rod(
    "hammer",
    LONG_GUN_LOCK_ESTIMATES.lever.radius,
    hammer,
    AutoMovieEngineVector3.create(
      0,
      LONG_GUN_LOCK_ESTIMATES.lever.spur,
      hammer.z + LONG_GUN_LOCK_ESTIMATES.lever.lean,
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
    travel: LONG_GUN_LOCK_ESTIMATES.lever.swing,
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
    travel: LONG_GUN_LOCK_ESTIMATES.lever.hammer,
    parts: ["hammer"],
    follows: {
      type: "ratio",
      id: "lever",
      ratio: LONG_GUN_LOCK_ESTIMATES.lever.hammer / LONG_GUN_LOCK_ESTIMATES.lever.swing,
    },
  });
}
