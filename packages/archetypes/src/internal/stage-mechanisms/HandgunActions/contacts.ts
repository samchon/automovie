import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * The contacts the firearm laws read: the `grip` from behind, the `trigger`'s
 * face at its reach, the `sight` at the breech and the `frontSight` its
 * radius ahead, both on the barrel's line, and the `muzzle`.
 * Parameter builder: The handgun under construction.
 * Parameter d: The handgun's dimensions.
 * Parameter bore: The barrel's line's height.
 * Parameter sight: Where the rear sight stands along the gun.
 * Parameter muzzle: Where the muzzle stands along the gun.
 * Parameter mouth: The muzzle's kind.
 */
export function contacts(
  builder: Builder,
  d: Drawn,
  bore: number,
  sight: number,
  muzzle: number,
  mouth: "socket" | "surface",
): void {
  const grip: number = bore - ESTIMATES.bore;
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
        grip - ESTIMATES.trigger.drop,
        d.triggerReach!,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: d.triggerTravel!,
    parts: ["trigger"],
  });
  const top: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    bore + ESTIMATES.sight,
    sight,
  );
  builder.affordance({
    id: "sight",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(top),
    extent: null,
  });
  builder.affordance({
    id: "frontSight",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top.y, sight + d.sightRadius!),
    ),
    extent: null,
  });
  builder.affordance({
    id: "muzzle",
    kind: mouth,
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bore, muzzle),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
