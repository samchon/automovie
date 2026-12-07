import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { ownsEquineComfortRows } from "../equine-animation-data/ownsEquineComfortRows";
import { ownsEquineLibertyRows } from "../equine-animation-data/ownsEquineLibertyRows";
import { planEquineComfortRows } from "../equine-animation-data/planEquineComfortRows";
import { planEquineEncounterRows } from "../equine-animation-data/planEquineEncounterRows";
import { planEquineLibertyRows } from "../equine-animation-data/planEquineLibertyRows";
import { ownsEquineHobbleRows } from "../equine-equipment/ownsEquineHobbleRows";
import { planEquineHobbleRows } from "../equine-equipment/planEquineHobbleRows";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";

import type { EquineStanceExtrasRow } from "./EquineStanceExtrasRow";

/**
 * Plan one row from a state through its family.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The row.
 * @returns Its plan.
 */
export function planEquineStanceExtras<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: EquineStanceExtrasRow,
): IEquineStanceRowsPlan {
  if (ownsEquineComfortRows(cue)) return planEquineComfortRows(body, start, cue);
  if (ownsEquineLibertyRows(cue)) return planEquineLibertyRows(body, start, cue);
  if (ownsEquineHobbleRows(cue)) return planEquineHobbleRows(body, start, cue);
  return planEquineEncounterRows(body, start, cue);
}
