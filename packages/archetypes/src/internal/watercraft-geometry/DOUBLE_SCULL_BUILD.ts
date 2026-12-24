import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";

/** The making of a double scull. All of it is authored: none was measured. */
export const DOUBLE_SCULL_BUILD: AutoMovieArchetypeDoubleScull.IBuild = {
  cockpit: 0.22,
  aft: { along: 0.37, half: 0.19, keel: 0.4 },
  fore: { along: 0.38, half: 0.28, keel: 0.4 },
  post: { half: 0.004, keel: 0.55, chine: 0.77 },
  section: { rim: 1.1, flat: 0.57, inner: 0.92 },
  fin: 0.002,
  place: {
    seat: 0.03,
    railWide: 0.023,
    railHigh: 0.035,
    railsApart: 0.21,
    plate: 0.024,
    bar: 0.02,
  },
  rigger: { under: 0.055, fore: 0.205, aft: 0.25, thick: 0.024, lock: 0.008, shank: 0.012 },
  paint: {
    hull: "#eeeae0",
    deck: "#a32725",
    carbon: "#282d34",
    board: "#d8d5cc",
  },
};
