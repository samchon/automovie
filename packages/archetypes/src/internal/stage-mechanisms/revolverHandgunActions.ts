import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { HANDGUN_ACTIONS_CHAMBERS } from "./HANDGUN_ACTIONS_CHAMBERS";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";
import { HANDGUN_ACTIONS_HAMMER } from "./HANDGUN_ACTIONS_HAMMER";
import type { HandgunActionsBuilder } from "./HandgunActionsBuilder";
import type { HandgunActionsDrawn } from "./HandgunActionsDrawn";
import { contactsHandgunActions } from "./contactsHandgunActions";
import { hammerHandgunActions as hammer } from "./hammerHandgunActions";
import { triggerHandgunActions } from "./triggerHandgunActions";

/**
 * Lay a revolver: a frame and grip, the barrel, the cylinder with its
 * chambers, the hammer and the loading gate, and the contacts.
 *
 * @param builder The handgun under construction.
 * @param d The handgun's dimensions.
 */
export function revolverHandgunActions(builder: HandgunActionsBuilder, d: HandgunActionsDrawn): void {
  const steel: IArchetypeBuilderTypesOptions = { color: "#2c2f33" };
  const top: number = d.height!;
  const bore: number = top - HANDGUN_ACTIONS_ESTIMATES.bore;
  const muzzle: number = d.length! - HANDGUN_ACTIONS_ESTIMATES.tip;
  const breech: number = muzzle - d.barrel!;
  const axis: number = bore - HANDGUN_ACTIONS_ESTIMATES.chamber;
  const back: number = breech - HANDGUN_ACTIONS_ESTIMATES.cylinder;
  builder.box(
    "grip",
    AutoMovieEngineVector3.create(
      HANDGUN_ACTIONS_ESTIMATES.grip,
      bore - HANDGUN_ACTIONS_ESTIMATES.bore,
      d.gripDepth!,
    ),
    AutoMovieEngineVector3.create(
      0,
      (bore - HANDGUN_ACTIONS_ESTIMATES.bore) / 2,
      d.gripDepth! / 2,
    ),
    { color: steel.color, density: HANDGUN_ACTIONS_ESTIMATES.density },
  );
  // The frame as wide as the cylinder, the read width, which it holds.
  builder.box(
    "frame",
    AutoMovieEngineVector3.create(
      d.width!,
      HANDGUN_ACTIONS_ESTIMATES.frame,
      back,
    ),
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
    HANDGUN_ACTIONS_ESTIMATES.barrel,
    AutoMovieEngineVector3.create(0, bore, breech),
    AutoMovieEngineVector3.create(0, bore, muzzle),
    steel,
  );
  builder.rod(
    "hammer",
    HANDGUN_ACTIONS_ESTIMATES.hammer,
    AutoMovieEngineVector3.create(0, bore, 0),
    AutoMovieEngineVector3.create(0, top, -HANDGUN_ACTIONS_ESTIMATES.tip),
    steel,
  );
  builder.box(
    "gate",
    AutoMovieEngineVector3.create(
      HANDGUN_ACTIONS_ESTIMATES.door.thickness,
      HANDGUN_ACTIONS_ESTIMATES.door.height,
      HANDGUN_ACTIONS_ESTIMATES.door.length,
    ),
    AutoMovieEngineVector3.create(
      -d.width! / 2,
      bore,
      back - HANDGUN_ACTIONS_ESTIMATES.door.length / 2,
    ),
    steel,
  );
  triggerHandgunActions(builder, d, bore - HANDGUN_ACTIONS_ESTIMATES.bore);
  contactsHandgunActions(builder, d, bore, back, muzzle, "surface");
  const full: number = hammer(HANDGUN_ACTIONS_HAMMER.full);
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
    follows: {
      type: "ratio",
      id: "hammer",
      ratio: 360 / HANDGUN_ACTIONS_CHAMBERS / full,
    },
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
    travel: HANDGUN_ACTIONS_ESTIMATES.gate,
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
  for (let k: number = 0; k < HANDGUN_ACTIONS_CHAMBERS; k++) {
    const angle: number = (2 * Math.PI * k) / HANDGUN_ACTIONS_CHAMBERS;
    builder.affordance({
      id: chamberIds[k]!,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          HANDGUN_ACTIONS_ESTIMATES.chamber * Math.sin(angle),
          axis + HANDGUN_ACTIONS_ESTIMATES.chamber * Math.cos(angle),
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
