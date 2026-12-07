import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";
import type { HandgunActionsBuilder } from "./HandgunActionsBuilder";
import type { HandgunActionsDrawn } from "./HandgunActionsDrawn";
import { contactsHandgunActions } from "./contactsHandgunActions";
import { layFlintlockFirearm } from "./layFlintlockFirearm";
import { triggerHandgunActions } from "./triggerHandgunActions";

/**
 * Lay a flintlock pistol: a stock with its grip, the barrel and the musket's
 * lock at its breech, and the contacts.
 *
 * @param builder The handgun under construction.
 * @param d The handgun's dimensions.
 */
export function flintlockHandgunActions(builder: HandgunActionsBuilder, d: HandgunActionsDrawn): void {
  const bore: number = d.height! - HANDGUN_ACTIONS_ESTIMATES.bore;
  const muzzle: number = d.length!;
  const breech: number = muzzle - d.barrel!;
  const wood: IArchetypeBuilderTypesOptions = {
    color: "#6b4a2f",
    density: HANDGUN_ACTIONS_ESTIMATES.density,
  };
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
    wood,
  );
  // The fore-stock runs from the backstrap under the barrel's rear `fore` share.
  const fore: number = breech + HANDGUN_ACTIONS_ESTIMATES.fore * d.barrel!;
  builder.box(
    "stock",
    AutoMovieEngineVector3.create(
      d.width!,
      HANDGUN_ACTIONS_ESTIMATES.stock,
      fore,
    ),
    AutoMovieEngineVector3.create(
      0,
      bore - HANDGUN_ACTIONS_ESTIMATES.stock / 2,
      fore / 2,
    ),
    wood,
  );
  builder.rod(
    "barrel",
    HANDGUN_ACTIONS_ESTIMATES.barrel,
    AutoMovieEngineVector3.create(0, bore, breech),
    AutoMovieEngineVector3.create(0, bore, muzzle),
    {
      color: "#2c2f33",
    },
  );
  triggerHandgunActions(builder, d, bore - HANDGUN_ACTIONS_ESTIMATES.bore);
  layFlintlockFirearm(builder, AutoMovieEngineVector3.create(0, bore, breech), {
    cock: "cock",
    spur: "spur",
    frizzen: "frizzen",
    pan: "pan",
  });
  contactsHandgunActions(builder, d, bore, breech, muzzle, "socket");
}
