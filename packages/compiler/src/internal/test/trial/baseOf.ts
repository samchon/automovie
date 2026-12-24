import type {
  IAutoMovieStagingBase,
  IAutoMovieStagingInterval,
  IAutoMovieStagingKeys,
  IAutoMovieStagingPace,
} from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** The movement of a body from which everything else departs as little as it can. */
export function baseOf(
  id: string,
  body: string,
  during: IAutoMovieStagingInterval,
  keys: readonly IAutoMovieStagingKeys.IKey[],
  rest: Partial<Pick<IAutoMovieStagingBase, "pace" | "root" | "ramp">> = {},
): IAutoMovieStagingBase {
  const pace: IAutoMovieStagingPace = { type: "keyed" };
  return { type: "base", id, location: TRIAL_LOCATION, body, during, keys, pace, ...rest };
}
