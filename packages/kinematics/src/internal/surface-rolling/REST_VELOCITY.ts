import type { IPlaceState } from "../least-work/IPlaceState";

/** The velocity of what does not move. */
export const REST_VELOCITY: IPlaceState["velocity"] = {
  linear: { x: 0, y: 0, z: 0 },
  angular: { x: 0, y: 0, z: 0 },
};
