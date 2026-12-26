import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";

/**
 * A remote control as its maker measures it.
 *
 * @reference [Apple, Apple TV 4K specifications](https://www.apple.com/apple-tv-4k/specs/):
 *   the Siri Remote.
 */
export const REMOTE_MODELS = {
  siri: { width: 0.035, height: 0.136, thickness: 0.00925, mass: 0.0696 },
} satisfies Readonly<Record<string, Readonly<Record<AutoMovieArchetypeRemote.Dimension, number>>>>;
