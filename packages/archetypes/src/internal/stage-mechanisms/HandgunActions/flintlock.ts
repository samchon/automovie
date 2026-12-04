import { AutoMovieEngineVector3 } from "@automovie/engine";
import { layFlintlock } from "../AutoMovieArchetypeFirearm";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { trigger } from "./trigger";
import { contacts } from "./contacts";

/**
 * Lay a flintlock pistol: a stock with its grip, the barrel and the musket's
 * lock at its breech, and the contacts.
 * Parameter builder: The handgun under construction.
 * Parameter d: The handgun's dimensions.
 */
export function flintlock(builder: Builder, d: Drawn): void {
  const bore: number = d.height! - ESTIMATES.bore;
  const muzzle: number = d.length! - ESTIMATES.bore;
  const breech: number = muzzle - d.barrel!;
  const wood: IFlintlockWood = {
    color: "#6b4a2f",
    density: ESTIMATES.density,
  };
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
    wood,
  );
  // The fore-stock runs from the backstrap under the barrel's rear `fore` share.
  const fore: number = breech + ESTIMATES.fore * d.barrel!;
  builder.box(
    "stock",
    AutoMovieEngineVector3.create(d.width!, ESTIMATES.stock, fore),
    AutoMovieEngineVector3.create(0, bore - ESTIMATES.stock / 2, fore / 2),
    wood,
  );
  builder.rod(
    "barrel",
    ESTIMATES.barrel,
    AutoMovieEngineVector3.create(0, bore, breech),
    AutoMovieEngineVector3.create(0, bore, muzzle),
    {
      color: "#2c2f33",
    },
  );
  trigger(builder, d, bore - ESTIMATES.bore);
  layFlintlock(
    builder,
    AutoMovieEngineVector3.create(0, bore, breech),
    {
      cock: "cock",
      spur: "spur",
      frizzen: "frizzen",
      pan: "pan",
    },
  );
  contacts(builder, d, bore, breech, muzzle, "socket");
}

interface IFlintlockWood {
  color: string;
  density: number;
}
