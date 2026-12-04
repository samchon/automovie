import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeHandgun } from "../../../weapons/AutoMovieArchetypeHandgun";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { trigger } from "./trigger";
import { contacts } from "./contacts";
import { handgunActionsHammer as hammer } from "./handgunActionsHammer";
import { HAMMER } from "./HAMMER";
import { CHAMBERS } from "./CHAMBERS";

/**
 * Lay a revolver: a frame and grip, the barrel, the cylinder with its
 * chambers, the hammer and the loading gate, and the contacts.
 * Parameter builder: The handgun under construction.
 * Parameter d: The handgun's dimensions.
 */
export function revolver(builder: Builder, d: Drawn): void {
  const steel: IRevolverSteel = { color: "#2c2f33" };
  const top: number = d.height!;
  const bore: number = top - ESTIMATES.bore;
  const muzzle: number = d.length! - ESTIMATES.bore;
  const breech: number = muzzle - d.barrel!;
  const axis: number = bore - ESTIMATES.chamber;
  const back: number = breech - ESTIMATES.cylinder;
  builder.box(
    "grip",
    AutoMovieEngineVector3.create(
      ESTIMATES.grip,
      bore - ESTIMATES.bore,
      d.gripDepth!,
    ),
    AutoMovieEngineVector3.create(
      0,
      (bore - ESTIMATES.bore) / 2,
      d.gripDepth! / 2,
    ),
    { color: steel.color, density: ESTIMATES.density },
  );
  // The frame as wide as the cylinder, the read width, which it holds.
  builder.box(
    "frame",
    AutoMovieEngineVector3.create(d.width!, ESTIMATES.frame, back),
    AutoMovieEngineVector3.create(0, bore, back / 2),
    steel,
  );
  builder.rod(
    "cylinder",
    d.width! / 2,
    AutoMovieEngineVector3.create(0, axis, back),
    AutoMovieEngineVector3.create(0, axis, breech),
    steel,
  );
  builder.rod(
    "barrel",
    ESTIMATES.barrel,
    AutoMovieEngineVector3.create(0, bore, breech),
    AutoMovieEngineVector3.create(0, bore, muzzle),
    steel,
  );
  builder.rod(
    "hammer",
    ESTIMATES.hammer,
    AutoMovieEngineVector3.create(0, bore, 0),
    AutoMovieEngineVector3.create(0, top, -ESTIMATES.tip),
    steel,
  );
  builder.box(
    "gate",
    AutoMovieEngineVector3.create(
      ESTIMATES.door.thickness,
      ESTIMATES.door.height,
      ESTIMATES.door.length,
    ),
    AutoMovieEngineVector3.create(
      -d.width! / 2,
      bore,
      back - ESTIMATES.door.length / 2,
    ),
    steel,
  );
  trigger(builder, d, bore - ESTIMATES.bore);
  contacts(builder, d, bore, back, muzzle, "surface");
  const full: number = hammer(HAMMER.full);
  builder.affordance({
    id: "hammer",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bore, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: full,
    parts: ["hammer"],
  });
  builder.affordance({
    id: "cylinder",
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, back),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: 360,
    parts: ["cylinder"],
    follows: { type: "ratio", id: "hammer", ratio: 360 / CHAMBERS / full },
  });
  builder.affordance({
    id: "gate",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-d.width! / 2, bore, back),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: ESTIMATES.gate,
    parts: ["gate"],
  });
  const chamberIds: readonly AutoMovieArchetypeHandgun.Affordance[] = [
    "chamber1",
    "chamber2",
    "chamber3",
    "chamber4",
    "chamber5",
    "chamber6",
  ];
  for (let k: number = 0; k < CHAMBERS; k++) {
    const angle: number = (2 * Math.PI * k) / CHAMBERS;
    builder.affordance({
      id: chamberIds[k]!,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          ESTIMATES.chamber * Math.sin(angle),
          axis + ESTIMATES.chamber * Math.cos(angle),
          back,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      rides: "cylinder",
    });
  }
}

interface IRevolverSteel {
  color: string;
}
