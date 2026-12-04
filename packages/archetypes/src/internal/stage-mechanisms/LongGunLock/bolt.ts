import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * A bolt action's bolt and magazine: the `bolt` hinge lifts the handle about
 * the bore's axis, and the `boltSlide` slider riding it draws the bolt and
 * its handle back by the stroke; the `magazine` is a socket in the receiver's
 * top, loaded from above.
 * Parameter builder: The gun under construction.
 * Parameter d: The gun's dimensions.
 */
export function bolt(builder: Builder, d: Drawn): void {
  const steel: IBoltSteel = { color: "#2c2f33" };
  const breech: number = d.length! - d.barrel!;
  const tail: number = breech - ESTIMATES.bolt.stroke - ESTIMATES.bolt.body;
  const knob: number = tail + ESTIMATES.bolt.knob;
  builder.rod(
    "bolt",
    ESTIMATES.bolt.radius,
    AutoMovieEngineVector3.create(0, 0, tail),
    AutoMovieEngineVector3.create(0, 0, breech),
    steel,
  );
  builder.rod(
    "bolt-handle",
    ESTIMATES.bolt.handle,
    AutoMovieEngineVector3.create(0, 0, knob),
    AutoMovieEngineVector3.create(-ESTIMATES.bolt.reach, 0, knob),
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
    travel: ESTIMATES.bolt.lift,
  });
  builder.affordance({
    id: "boltSlide",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-ESTIMATES.bolt.reach, 0, knob),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: ESTIMATES.bolt.stroke,
    parts: ["bolt", "bolt-handle"],
    rides: "bolt",
  });
  builder.affordance({
    id: "magazine",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        ESTIMATES.bolt.well,
        breech - ESTIMATES.bolt.stroke / 2,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
}

interface IBoltSteel {
  color: string;
}
