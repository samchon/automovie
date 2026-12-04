import type { IAutoMovieProfile } from "@automovie/interface";

import { HUMANOID_GAITS } from "../../internal/gait-admission/HUMANOID_GAITS";

/*
 * The canonical humanoid profile fixture: the same locomotion vocabulary as
 * HUMANOID_GAITS, packaged as reusable profile data so a host can bind
 * it onto any humanoid skeleton without hand-authored TypeScript clips.
 *
 * The gait array is allocated once at module load in the table's declared
 * order; its elements alias the owning gait table. Drivers and limits are
 * empty, so this profile adds no control or ROM enforcement. Hosts must not
 * mutate the shared rows, and the profile retains no process or renderer
 * state.
 */
export const HUMANOID_PROFILE: IAutoMovieProfile = {
  id: "humanoid",
  name: "humanoid",
  drivers: [],
  limits: [],
  gaits: [
    HUMANOID_GAITS.walk,
    HUMANOID_GAITS.run,
    HUMANOID_GAITS.sprint,
    HUMANOID_GAITS.sneak,
    HUMANOID_GAITS.march,
  ],
};
