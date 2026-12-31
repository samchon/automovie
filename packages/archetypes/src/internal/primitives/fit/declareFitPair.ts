import type { AutoMovieArchetypeFit } from "../../../primitives/physics/AutoMovieArchetypeFit";

/** State both sides of one radial fit with opposite roles and unchanged values. */
export function declareFitPair({ spec, pilot, bore, clearance }: AutoMovieArchetypeFit.IInput): AutoMovieArchetypeFit.IPair {
  return {
    pilot: { spec, radius: pilot, clearance, role: "pilot" },
    bore: { spec, radius: bore, clearance, role: "bore" },
  };
}
