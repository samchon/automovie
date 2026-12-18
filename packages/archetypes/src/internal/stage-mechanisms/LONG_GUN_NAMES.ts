import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/** Each kind's model name. */
export const LONG_GUN_NAMES: Readonly<Record<AutoMovieArchetypeLongGun.Kind, string>> =
  {
    carbine: "carbine",
    shotgun: "pump shotgun",
    musket: "flintlock musket",
    rifle: "bolt-action rifle",
    leverAction: "lever-action rifle",
  };
