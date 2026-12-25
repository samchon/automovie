import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { HIGH_JUMP_PARTS } from "./HIGH_JUMP_PARTS";

/**
 * What an apparatus of the rules measures where its author says nothing, by kind. A
 * high jump's uprights stand as far apart as they may.
 */
export const HIGH_JUMP_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeHighJump.Kind,
    Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>
  >
> = {
  highJump: {
    ...HIGH_JUMP_PARTS.standard,
    ...HIGH_JUMP_PARTS.supports,
    span: 4.04,
  },
  poleVault: { ...HIGH_JUMP_PARTS.standard, ...HIGH_JUMP_PARTS.pegs },
};
