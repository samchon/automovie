import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { createBlockRig } from "./createBlockRig";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_WORLD } from "./TRIAL_WORLD";
import { turnBy } from "./turnBy";

/**
 * A cart that drives 4 m along Z in 4 seconds, with a crate on it and a box 1 m beside it, and what a
 * case adds. The moment `half` comes after 2 seconds.
 *
 * The numbers of the statements are 0 to 2 for the moments, 3 for the way `drives` and 4 on for those
 * of the case.
 */
export function createDrive(added: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging {
  const block = (id: string, sites: Parameters<typeof createBlockRig>[0]["sites"] = []) =>
    createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites });
  const patch = { x: 0.1, z: 0.1 };
  const at = (x: number, y: number) => ({ place: { position: { x, y, z: 0 }, rotation: TRIAL_ORIGIN.rotation } });
  return {
    ...TRIAL_SETTING, id: "drive", end: atMoment("end"),
    bodies: [
      placeBody("cart", block("cart", [{ id: "top", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, patch }]), {}, true),
      placeBody("crate", block("crate", [{ id: "under", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("z", 180) }, patch }]), at(0.02, 0.2)),
      placeBody("box", block("box"), at(1, 0), true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
      {
        type: "path", id: "drives", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 4 } }],
        },
      },
      ...added,
    ],
  };
}
