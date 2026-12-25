import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";

/** The build of a fictional ship. The sizes are estimates that an author can state over. */
export const SCENIC_SHIP_BUILD: Readonly<AutoMovieArchetypeScenicShip.IBuild> = {
  stand: { width: 0.85, depth: 0.75 },
  aftDeck: { behind: 0.24, width: 0.38, depth: 0.07 },
  helm: {
    width: 0.03,
    tyre: 0.02,
    rim: 0.02,
    hub: 0.05,
    hubLength: 0.08,
    axle: 0.012,
    spoke: 0.012,
    spokes: 8,
  },
  pedestalRise: 0.1,
  rudder: { gap: 0.04, arm: 0.02, arms: [0.8, 0.2] },
  steeringOar: { gap: 0.01, blade: 0.85, lowerArm: 0.25, upperArm: 0.05 },
  masts: [
    { at: -0.17, height: 1.25, yards: 2 },
    { at: 0.035, height: 1.65, yards: 2 },
    { at: 0.25, height: 1.45, yards: 2 },
  ],
  sails: { top: 0.93, taper: 0.27, span: 0.95, over: 0.1, strap: 0.1 },
  benchSupport: { width: 0.55, depth: 0.5 },
};
