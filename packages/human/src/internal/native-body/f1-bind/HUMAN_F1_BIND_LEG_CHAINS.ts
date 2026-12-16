import { pairedHumanBindChains } from "../capsule-bind/pairedHumanBindChains";
import { humanF1CentresBones } from "../f1-centres/humanF1CentresBones";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";

/** The articulated part of a leg path stops at the ankle. */
export const HUMAN_F1_BIND_LEG_CHAINS: readonly [readonly string[], readonly string[]] =
  pairedHumanBindChains(humanF1CentresBones(HUMAN_F1_PLACING_PATHS.leg!));
