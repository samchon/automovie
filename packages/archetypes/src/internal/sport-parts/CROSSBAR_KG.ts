import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";

/** The most that the rule of `HIGH_JUMP_BAR_SOURCE` lets a crossbar weigh, kilograms. */
export const CROSSBAR_KG: Readonly<Record<AutoMovieArchetypeHighJump.Kind, number>> = {
  highJump: 2,
  poleVault: 2.25,
};
