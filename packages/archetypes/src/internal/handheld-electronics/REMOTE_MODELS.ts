import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";

/**
 * A remote control as its maker measures it.
 *
 * @reference Apple, Apple TV 4K specifications,
 *   https://www.apple.com/apple-tv-4k/specs/: the Siri Remote.
 */
export const REMOTE_MODELS: Readonly<
  Record<
    AutoMovieArchetypeRemote.Model,
    Readonly<Record<AutoMovieArchetypeRemote.Dimension, number>>
  >
> = {
  siri: { width: 0.035, height: 0.136, thickness: 0.00925, mass: 0.0696 },
};
