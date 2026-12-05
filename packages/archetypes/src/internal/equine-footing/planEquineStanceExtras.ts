import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { ownsEquineComfortRows as equineComfortRowsOwns } from "../equine-animation-data/ownsEquineComfortRows";
import { planEquineComfortRows as equineComfortRowsPlan } from "../equine-animation-data/planEquineComfortRows";
import { planEquineEncounterRows as equineEncounterRowsPlan } from "../equine-animation-data/planEquineEncounterRows";
import { ownsEquineHobbleRows as equineHobbleRowsOwns } from "../equine-equipment/ownsEquineHobbleRows";
import { planEquineHobbleRows as equineHobbleRowsPlan } from "../equine-equipment/planEquineHobbleRows";
import { ownsEquineLibertyRows as equineLibertyRowsOwns } from "../equine-animation-data/ownsEquineLibertyRows";
import { planEquineLibertyRows as equineLibertyRowsPlan } from "../equine-animation-data/planEquineLibertyRows";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";

import type { EquineStanceExtrasRow } from "./EquineStanceExtrasRow";

/**
 * Plan one row from a state through its family.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The row.
 * Returns: Its plan.
 */
export function planEquineStanceExtras<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: EquineStanceExtrasRow,
): IEquineStanceRowsPlan {
  if (equineComfortRowsOwns(cue))
    return equineComfortRowsPlan(body, start, cue);
  if (equineLibertyRowsOwns(cue))
    return equineLibertyRowsPlan(body, start, cue);
  if (equineHobbleRowsOwns(cue))
    return equineHobbleRowsPlan(body, start, cue);
  return equineEncounterRowsPlan(body, start, cue);
}
