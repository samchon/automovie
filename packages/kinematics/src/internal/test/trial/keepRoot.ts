import type { IAutoMovieStagingBase } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { spanOf } from "./spanOf";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/**
 * The root stays where it is at the begin.
 *
 * It is an aid for a rig whose masses nobody knows, because no movement of the
 * mass can be found there. Nobody claims the balance of such a motion.
 */
export function keepRoot(body: string): IAutoMovieStagingBase {
  return baseOf("stays", body, spanOf(atMoment("begin")), [], { root: { keys: [{ at: atMoment("begin"), place: TRIAL_ORIGIN }] } });
}
