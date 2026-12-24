import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const LONG_GUN_KINDS: readonly AutoMovieArchetypeLongGun.Kind[] = kindsOf<AutoMovieArchetypeLongGun.Kind>(
  {
    carbine: true,
    shotgun: true,
    musket: true,
    rifle: true,
    leverAction: true,
  },
);
