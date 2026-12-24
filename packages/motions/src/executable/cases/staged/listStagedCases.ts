import type { IStagedCase } from "./IStagedCase";
import { coSpeechCases } from "./coSpeechCases";
import { emblemCases } from "./emblemCases";
import { facialCases } from "./facialCases";
import { gazeCases } from "./gazeCases";
import { headGestureCases } from "./headGestureCases";
import { jumpCases } from "./jumpCases";
import { lineWalkCases } from "./lineWalkCases";
import { oculomotorCases } from "./oculomotorCases";
import { oralHabitCases } from "./oralHabitCases";
import { reachCases } from "./reachCases";
import { voiceCases } from "./voiceCases";

/** Every use of the acts, family after family. */
export function listStagedCases(): readonly IStagedCase[] {
  return [
    ...reachCases(), ...lineWalkCases(), ...jumpCases(), ...gazeCases(), ...oculomotorCases(), ...headGestureCases(), ...facialCases(), ...oralHabitCases(),
    ...voiceCases(), ...coSpeechCases(), ...emblemCases(),
  ];
}
