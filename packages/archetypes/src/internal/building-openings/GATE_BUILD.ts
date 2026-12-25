import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";

/**
 * The build of a gate, an estimate but for the wing's foot: the Speedlane
 * Swing's elevation shows it 200 mm above the floor (`GATE_SPEEDLANE.ts`).
 */
export const GATE_BUILD: AutoMovieArchetypeGate.IBuild = {
  hub: { reach: 0.06, radius: 0.045, turn: 360 },
  wing: { foot: 0.2, post: 0.03, gap: 0.01, swing: 90 },
};
