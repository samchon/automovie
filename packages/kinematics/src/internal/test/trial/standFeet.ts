import type { IAutoMovieFrameReference, IAutoMovieStagingRelation } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { meetAt } from "./meetAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { spanOf } from "./spanOf";
import { TRIAL_SIDES } from "./TRIAL_SIDES";

/**
 * Heel and toes of both feet on the floor from the moment `begin` on, below the hips and
 * `ahead` of them.
 *
 * @param who The body, the frame on the floor below its hips, and what stands before
 *   each id. Absent, the body `person` at the origin.
 */
export function standFeet(
  stature: number,
  ahead: number = 0,
  who: { readonly body: string; readonly under: IAutoMovieFrameReference; readonly prefix: string } = { body: "person", under: onBody("ground", "floor"), prefix: "" },
): readonly IAutoMovieStagingRelation[] {
  const { body, under, prefix } = who;
  const foot: number = 0.152 * stature;
  return TRIAL_SIDES.flatMap(({ side, sign }) => [
    { part: "Heel", z: ahead - 0.25 * foot },
    { part: "Toes", z: ahead + 0.48 * foot },
  ].map(({ part, z }) => meetAt(
    `${prefix}${side}${part}Stands`, spanOf(atMoment("begin")),
    offsetFrom(under, { x: sign * 0.0955 * stature, y: 0, z }), onBody(body, `${side}${part}`),
  )));
}
