import type { IAutoMovieStagingInstant } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** A moment at a fixed second. */
export function momentAt(id: string, second: number): IAutoMovieStagingInstant {
  return { type: "instant", id, location: TRIAL_LOCATION, at: { type: "second", second } };
}
