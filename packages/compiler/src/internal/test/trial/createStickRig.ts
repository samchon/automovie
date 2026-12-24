import type { IAutoMovieRig } from "@automovie/interface";

import { createBlockRig } from "./createBlockRig";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { turnBy } from "./turnBy";

/** A stick of 0.4 m along X with its middle at the root: `grip` above, `under` below. */
export function createStickRig(): IAutoMovieRig {
  const thick: number = 0.01;
  return createBlockRig({
    id: "stick", half: { x: 0.2, y: thick, z: thick }, mass: 0.2,
    sites: [
      { id: "grip", frame: { position: { x: 0, y: thick, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      { id: "under", frame: { position: { x: 0, y: -thick, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.2, z: thick } },
    ],
  });
}
