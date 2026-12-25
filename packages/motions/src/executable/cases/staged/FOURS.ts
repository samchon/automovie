import { SIDES } from "../../../internal/whole-body/SIDES";

/** The parts on which somebody is on hands and knees. */
export const FOURS: readonly string[] = SIDES.flatMap((side) => [`${side}Palm`, `${side}Knee`, `${side}ToePads`]);
