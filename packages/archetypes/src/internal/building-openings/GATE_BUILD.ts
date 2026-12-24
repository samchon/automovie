import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";

/**
 * The build of a gate, authored but for the wing's foot: the Speedlane Swing's
 * elevation shows it 200 mm above the floor (`GATE_SPEEDLANE.ts`).
 */
export const GATE_BUILD: AutoMovieArchetypeGate.IBuild = {
  cabinetColor: "#b9bec4",
  metalColor: "#55595f",
  wingColor: "#d6e6ef",
  hub: { reach: 0.06, radius: 0.045, turn: 360 },
  wing: { foot: 0.2, post: 0.03, gap: 0.01, swing: 90 },
};
