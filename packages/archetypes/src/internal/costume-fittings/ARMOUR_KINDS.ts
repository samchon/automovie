import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { COSTUME_HELMET_KINDS } from "./COSTUME_HELMET_KINDS";

/** Every kind of armour, the helmets first. */
export const ARMOUR_KINDS: readonly AutoMovieArchetypeArmour.Kind[] = [
  ...COSTUME_HELMET_KINDS,
  "cuirass",
  "mail",
  "gauntlet",
  "vambrace",
  "greave",
];
