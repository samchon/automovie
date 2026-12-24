import type { IAutoMovieRig } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/**
 * Hinges in a row, each on the link of the one before, with one coordinate `turn` that rests at 0.
 *
 * @param hinges Ids of the joints, from the root on.
 * @param limits Greatest rates of each. Absent, it has none.
 */
export function createRowRig(
  id: string,
  hinges: readonly string[],
  limits: { readonly speed?: number; readonly acceleration?: number } = {},
): IAutoMovieRig {
  return {
    type: "rig", id, location: TRIAL_LOCATION,
    links: [{ id: "root", mass: null, solids: [] }, ...hinges.map((hinge) => ({ id: `${hinge}Link`, mass: null, solids: [] }))],
    joints: hinges.map((hinge, index) => ({
      id: hinge, parent: index === 0 ? "root" : `${hinges[index - 1]}Link`, child: `${hinge}Link`, frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: 0, ...limits }],
      },
    })),
  };
}
