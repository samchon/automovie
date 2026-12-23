import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/**
 * The build of a light aircraft. The propeller's 76 in diameter, its 11.25 in
 * ground clearance and the 65 in wheelbase are those of the Cessna 172S
 * (Textron Aviation, 172S Pilot's Operating Handbook, section 1). The cabin, its
 * controls and the moving surfaces are authored; none was measured.
 */
export const AIRCRAFT_BUILD: AutoMovieArchetypeAircraft.IBuild = {
  propeller: {
    diameter: 76 * AutoMovieArchetypeUnits.INCH,
    clearance: 11.25 * AutoMovieArchetypeUnits.INCH,
  },
  wheelbase: 65 * AutoMovieArchetypeUnits.INCH,
  steer: 10,
  skin: 0.03,
  door: {
    behindStrut: 0.08,
    width: 0.8,
    sill: 0.08,
    header: 0.1,
    window: 0.5,
    swing: 70,
  },
  seat: {
    across: 0.27,
    width: 0.42,
    depth: 0.45,
    height: 0.3,
    back: 0.6,
    behind: 0.05,
  },
  panel: { ahead: 0.25, height: 0.3 },
  yoke: { height: 0.6, width: 0.3, pull: 0.15, push: 0.12, turn: 90 },
  pedals: { ahead: 0.6, apart: 0.2, travel: 0.07 },
  surfaces: {
    gap: 0.006,
    flap: { from: 0.14, to: 0.54, chord: 0.25, turn: 30 },
    aileron: { from: 0.56, to: 0.95, chord: 0.2, turn: 18 },
    elevator: { from: 0.18, to: 0.96, chord: 0.4, up: 28, down: 23 },
    rudder: { chord: 0.6, turn: 17 },
  },
};
