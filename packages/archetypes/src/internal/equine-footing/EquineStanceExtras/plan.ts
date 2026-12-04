import type { IPrepared } from "../../equine-body-placement/EquineBodyPose";
import {
  owns as equineComfortRowsOwns,
  plan as equineComfortRowsPlan,
} from "../../equine-animation-data/EquineComfortRows";
import { plan as equineEncounterRowsPlan } from "../../equine-animation-data/EquineEncounterRows";
import {
  owns as equineHobbleRowsOwns,
  plan as equineHobbleRowsPlan,
} from "../../equine-equipment/EquineHobbleRows";
import {
  owns as equineLibertyRowsOwns,
  plan as equineLibertyRowsPlan,
} from "../../equine-animation-data/EquineLibertyRows";
import type { IState, IPlan } from "../EquineStanceRows";

import type { Row } from "./Row";

/**
 * Plan one row from a state through its family.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The row.
 * Returns: Its plan.
 */
export function plan<Id extends string, D extends string>(
  body: IPrepared<Id, D>,
  start: IState,
  cue: Row,
): IPlan {
  if (equineComfortRowsOwns(cue))
    return equineComfortRowsPlan(body, start, cue);
  if (equineLibertyRowsOwns(cue))
    return equineLibertyRowsPlan(body, start, cue);
  if (equineHobbleRowsOwns(cue))
    return equineHobbleRowsPlan(body, start, cue);
  return equineEncounterRowsPlan(body, start, cue);
}
