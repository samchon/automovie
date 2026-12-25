import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";

/**
 * An estimated mouthpiece, half as wide as the tube; no snorkel was measured.
 * It goes out beside the cheek, back along it and down, so that it enters the
 * chamber under the barrel.
 */
export const SNORKEL_BUILD: Readonly<AutoMovieArchetypeSnorkel.IBuild> = {
  way: { x: 0.768, y: -0.28, z: -0.576 },
  mouthpiece: 0.5,
};
