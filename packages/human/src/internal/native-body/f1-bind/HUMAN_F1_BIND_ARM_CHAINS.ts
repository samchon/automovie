import { pairedHumanBindChains } from "../capsule-bind/pairedHumanBindChains";
import { humanF1CentresBones } from "../f1-centres/humanF1CentresBones";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";

/** The arm path's articulated pivots, ending at the central knuckle. */
export const HUMAN_F1_BIND_ARM_CHAINS: readonly [readonly string[], readonly string[]] =
  pairedHumanBindChains(humanF1CentresBones(HUMAN_F1_PLACING_PATHS.arm!));
