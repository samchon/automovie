import type { IAutoMovieStagingAddition, IAutoMovieStagingAdditionLaw, IAutoMovieStagingInterval } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** An addition on the coordinate `turn` of one hinge, as many degrees as its law says. */
export function addOver(
  id: string,
  body: string,
  hinge: string,
  during: IAutoMovieStagingInterval,
  law: IAutoMovieStagingAdditionLaw,
  ramp: number = 0,
): IAutoMovieStagingAddition {
  return {
    type: "addition", id, location: TRIAL_LOCATION, during, law, ramp,
    on: [{ type: "coordinate", coordinate: { body, of: hinge, axis: "turn" }, factor: 1 }],
  };
}
