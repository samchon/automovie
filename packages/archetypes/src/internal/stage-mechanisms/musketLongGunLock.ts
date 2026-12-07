import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { LONG_GUN_LOCK_BAYONET_APPROACH } from "./LONG_GUN_LOCK_BAYONET_APPROACH";
import { LONG_GUN_LOCK_ESTIMATES } from "./LONG_GUN_LOCK_ESTIMATES";
import { LONG_GUN_LOCK_PIPES } from "./LONG_GUN_LOCK_PIPES";
import type { LongGunLockBuilder } from "./LongGunLockBuilder";
import type { LongGunLockDrawn } from "./LongGunLockDrawn";
import { layFlintlockFirearm } from "./layFlintlockFirearm";
import { pipeFrontLongGunLock } from "./pipeFrontLongGunLock";

/**
 * A flintlock musket's lock, ramrod and contacts: the lock at the breech
 * (`AutoMovieArchetypeFirearm.layFlintlock`: the `pan`, the `frizzen` and the
 * `cock`); the `ramrod` under the barrel, its head at the muzzle, drawn
 * forward out of its pipes until its tail leaves the front `pipe`; the
 * `muzzle` as a socket for the cartridge and the rod, and the `bayonet`'s
 * socket over the muzzle.
 *
 * @param builder The gun under construction, its stock and barrel laid.
 * @param d The gun's dimensions.
 */
export function musketLongGunLock(builder: LongGunLockBuilder, d: LongGunLockDrawn): void {
  const steel: IArchetypeBuilderTypesOptions = { color: "#2c2f33" };
  const length: number = d.length!;
  const breech: number = length - d.barrel!;
  layFlintlockFirearm(builder, AutoMovieEngineVector3.create(0, 0, breech), {
    cock: "cock",
    spur: "spur",
    frizzen: "frizzen",
    pan: "pan",
  });

  // The ramrod under the barrel, the barrel's length, its head at the muzzle; its pipes along the fore-end.
  const rod: number = d.barrel!;
  const below: number = -LONG_GUN_LOCK_ESTIMATES.rod.below;
  builder.rod(
    "ramrod",
    LONG_GUN_LOCK_ESTIMATES.rod.radius,
    AutoMovieEngineVector3.create(0, below, length - rod),
    AutoMovieEngineVector3.create(0, below, length),
    steel,
  );
  const front: number = pipeFrontLongGunLock(d);
  for (let k: number = 0; k < LONG_GUN_LOCK_PIPES; k++)
    builder.rod(
      `pipe-${k + 1}`,
      LONG_GUN_LOCK_ESTIMATES.rod.band,
      AutoMovieEngineVector3.create(
        0,
        below,
        front - (k * (front - breech)) / LONG_GUN_LOCK_PIPES - LONG_GUN_LOCK_ESTIMATES.rod.ring,
      ),
      AutoMovieEngineVector3.create(
        0,
        below,
        front - (k * (front - breech)) / LONG_GUN_LOCK_PIPES + LONG_GUN_LOCK_ESTIMATES.rod.ring,
      ),
      { color: "#b08d57" },
    );
  // The front pipe's mouth, which the rod's tail clears when fully drawn and where it is returned.
  const mouth: number = front + LONG_GUN_LOCK_ESTIMATES.rod.ring;

  builder.affordance({
    id: "ramrod",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, below, length),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: mouth - (length - rod),
    parts: ["ramrod"],
  });
  builder.affordance({
    id: "pipe",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, below, mouth),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "bayonet",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, length),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });

  // The bayonet's approach shares the seat's attitude on the bore's line, so
  // a socket fixed through it slides straight back over the muzzle.
  builder.affordance({
    id: "bayonetEntry",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        0,
        length + LONG_GUN_LOCK_BAYONET_APPROACH,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
