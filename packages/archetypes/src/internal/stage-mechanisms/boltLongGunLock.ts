import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { LONG_GUN_LOCK_ESTIMATES } from "./LONG_GUN_LOCK_ESTIMATES";
import type { LongGunLockBuilder } from "./LongGunLockBuilder";
import type { LongGunLockDrawn } from "./LongGunLockDrawn";

/**
 * A bolt action's bolt and magazine: the `bolt` hinge lifts the handle about
 * the bore's axis, and the `boltSlide` slider riding it draws the bolt and
 * its handle back by the stroke; the `magazine` is a socket in the receiver's
 * top, loaded from above.
 *
 * @param builder The gun under construction.
 * @param d The gun's dimensions.
 */
export function boltLongGunLock(builder: LongGunLockBuilder, d: LongGunLockDrawn): void {
  const steel: IArchetypeBuilderTypesOptions = { color: "#2c2f33" };
  const breech: number = d.length! - d.barrel!;
  const tail: number = breech - LONG_GUN_LOCK_ESTIMATES.bolt.stroke - LONG_GUN_LOCK_ESTIMATES.bolt.body;
  const knob: number = tail + LONG_GUN_LOCK_ESTIMATES.bolt.knob;
  builder.rod(
    "bolt",
    LONG_GUN_LOCK_ESTIMATES.bolt.radius,
    AutoMovieEngineVector3.create(0, 0, tail),
    AutoMovieEngineVector3.create(0, 0, breech),
    steel,
  );
  builder.rod(
    "bolt-handle",
    LONG_GUN_LOCK_ESTIMATES.bolt.handle,
    AutoMovieEngineVector3.create(0, 0, knob),
    AutoMovieEngineVector3.create(-LONG_GUN_LOCK_ESTIMATES.bolt.reach, 0, knob),
    steel,
  );
  builder.affordance({
    id: "bolt",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, knob),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(-1, 0, 0),
    ),
    extent: null,
    travel: LONG_GUN_LOCK_ESTIMATES.bolt.lift,
  });
  builder.affordance({
    id: "boltSlide",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        -LONG_GUN_LOCK_ESTIMATES.bolt.reach,
        0,
        knob,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: LONG_GUN_LOCK_ESTIMATES.bolt.stroke,
    parts: ["bolt", "bolt-handle"],
    rides: "bolt",
  });
  builder.affordance({
    id: "magazine",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        LONG_GUN_LOCK_ESTIMATES.bolt.well,
        breech - LONG_GUN_LOCK_ESTIMATES.bolt.stroke / 2,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
}
