import type { IHumanRestAngles } from "./IHumanRestAngles";
import { REVERSED } from "./REVERSED";

/*
 * A right leg's bone: abduction about Z and twist about Y.
 */
export const RIGHT_LEG: IHumanRestAngles = {
  abduction: REVERSED,
  twist: REVERSED,
};
