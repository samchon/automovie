import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind of armour, the helmets first. */
export const ARMOUR_KINDS: readonly AutoMovieArchetypeArmour.Kind[] = kindsOf<AutoMovieArchetypeArmour.Kind>(
  {
    openHelmet: true,
    closedHelmet: true,
    brimmedHelmet: true,
    cuirass: true,
    mail: true,
    gauntlet: true,
    vambrace: true,
    greave: true,
  },
);
