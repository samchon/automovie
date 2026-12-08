import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../../generation/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import type { IHumanTrunkLengthParams } from "../../trunk-connections/trunk-length/IHumanTrunkLengthParams";
import { evaluateHumanNeckMove } from "../../trunk-connections/trunk-length/evaluateHumanNeckMove";

/**
 * Evaluate F1's unit level neck-length ramp by delegating to
 * `evaluateHumanNeckMove` with `HUMAN_F1_TRUNK_LENGTH_PARAMS` as default.
 */
export function humanF1TrunkLengthNeckMove(
  s: number,
  params: IHumanTrunkLengthParams = HUMAN_F1_TRUNK_LENGTH_PARAMS,
): [number, number, number] {
  return evaluateHumanNeckMove(s, params);
}
