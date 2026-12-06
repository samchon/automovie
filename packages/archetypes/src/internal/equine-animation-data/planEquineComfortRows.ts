import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { planEquineCampOut as equineCampOutPlan } from "../equine-footing/planEquineCampOut";
import { cowKickEquineHoofRows } from "../equine-footing/cowKickEquineHoofRows";
import { pawEquineHoofRows } from "../equine-footing/pawEquineHoofRows";
import { stampEquineHoofRows } from "../equine-footing/stampEquineHoofRows";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import { restEquineComfortRows } from "./restEquineComfortRows";
import { shakeEquineComfortRows } from "./shakeEquineComfortRows";

/**
 * Plan one comfort row from a state.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The row.
 * @returns Its plan, returning to the start.
 * @throws {RangeError} For a paw whose strokes are not a positive whole
 * number.
 */
export function planEquineComfortRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.Row,
): IEquineStanceRowsPlan {
  if (cue.kind === "rest") return restEquineComfortRows(body, start, cue);
  if (cue.kind === "paw") return pawEquineHoofRows(body, start, cue);
  if (cue.kind === "stamp") return stampEquineHoofRows(body, start, cue);
  if (cue.kind === "cowKick") return cowKickEquineHoofRows(body, start, cue);
  if (cue.kind === "shake") return shakeEquineComfortRows(body, start, cue);
  return equineCampOutPlan(body, start, cue);
}
