import { readHumanDistalBindPath } from "../capsule-bind/readHumanDistalBindPath";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_BIND_LEG_CHAINS } from "./HUMAN_F1_BIND_LEG_CHAINS";

/** The part of the leg path shared by the ankle and hip capsule fits. */
export const HUMAN_F1_BIND_FOOT_CHAIN: readonly string[] =
  readHumanDistalBindPath(
    HUMAN_F1_PLACING_PATHS.leg!,
    HUMAN_F1_BIND_LEG_CHAINS[0],
  );
