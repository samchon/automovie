import type { IAutoMovieStaging } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** What all stagings of the trial share. No pair of bodies keeps a distance. */
export const TRIAL_SETTING: Pick<IAutoMovieStaging, "type" | "location" | "tolerance" | "gravity" | "clearance"> = {
  type: "staging",
  location: TRIAL_LOCATION,
  tolerance: { distance: 0.005, angle: 1, time: 0.001 },
  gravity: { x: 0, y: -9.80665, z: 0 },
  clearance: null,
};
