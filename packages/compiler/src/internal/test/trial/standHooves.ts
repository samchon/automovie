import type { IAutoMovieStagingRelation } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { meetAt } from "./meetAt";
import { onBody } from "./onBody";
import { spanOf } from "./spanOf";
import { TRIAL_SIDES } from "./TRIAL_SIDES";

/** Four hooves on the floor from the moment `begin` on, each where its limb rests. */
export function standHooves(): readonly IAutoMovieStagingRelation[] {
  return TRIAL_SIDES.flatMap(({ side }) => ["Fore", "Hind"].map((place) => meetAt(
    `${side}${place}Stands`, spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("horse", `${side}${place}Hoof`),
  )));
}
