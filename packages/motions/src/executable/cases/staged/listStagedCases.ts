import type { IStagedCase } from "./IStagedCase";
import { facialCases } from "./facialCases";
import { gazeCases } from "./gazeCases";
import { headGestureCases } from "./headGestureCases";
import { jumpCases } from "./jumpCases";
import { lineWalkCases } from "./lineWalkCases";
import { oculomotorCases } from "./oculomotorCases";
import { oralHabitCases } from "./oralHabitCases";
import { reachCases } from "./reachCases";

/** Every use of the acts, family after family. */
export function listStagedCases(): readonly IStagedCase[] {
  return [...reachCases(), ...lineWalkCases(), ...jumpCases(), ...gazeCases(), ...oculomotorCases(), ...headGestureCases(), ...facialCases(), ...oralHabitCases()];
}
