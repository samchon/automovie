import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";

/**
 * What a casing measures where its author says nothing, metres and kilograms.
 *
 * All estimated to look right beside the four sizes `STAGE_CASING` was read
 * for.
 */
export const STAGE_CASING_REFERENCE = {
  shoulder: 0.0112,
  neckLength: 0.0095,
  shoulderLength: 0.0045,
  lip: 0.0012,
  groove: 0.0104,
  grooveLength: 0.0009,
  head: 0.005,
  wall: 0.0004,
  mass: 0.013,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStageCasing.Dimension, number>>
>;
