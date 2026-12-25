import type { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";

/**
 * Tablets as their maker measures them.
 *
 * @reference [Apple, iPad specifications](https://support.apple.com/en-us/111840):
 *   both configurations.
 */
export const TABLET_MODELS = {
  wifi: { width: 0.1795, height: 0.2486, thickness: 0.007, mass: 0.477 },
  cellular: {
    width: 0.1795,
    height: 0.2486,
    thickness: 0.007,
    mass: 0.481,
  },
} satisfies Readonly<Record<string, Readonly<Record<AutoMovieArchetypeTablet.Dimension, number>>>>;
