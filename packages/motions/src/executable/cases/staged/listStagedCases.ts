import type { IStagedCase } from "./IStagedCase";
import { activityCases } from "./activityCases";
import { applauseCases } from "./applauseCases";
import { coSpeechCases } from "./coSpeechCases";
import { drillCases } from "./drillCases";
import { emblemCases } from "./emblemCases";
import { emoteCases } from "./emoteCases";
import { facialCases } from "./facialCases";
import { feelingCases } from "./feelingCases";
import { gazeCases } from "./gazeCases";
import { greetingCases } from "./greetingCases";
import { headGestureCases } from "./headGestureCases";
import { jumpCases } from "./jumpCases";
import { kneelCases } from "./kneelCases";
import { lineWalkCases } from "./lineWalkCases";
import { oculomotorCases } from "./oculomotorCases";
import { oneLegCases } from "./oneLegCases";
import { oralHabitCases } from "./oralHabitCases";
import { plyometricCases } from "./plyometricCases";
import { reachCases } from "./reachCases";
import { restlessCases } from "./restlessCases";
import { selfTouchCases } from "./selfTouchCases";
import { signalCases } from "./signalCases";
import { voiceCases } from "./voiceCases";
import { walkingStyleCases } from "./walkingStyleCases";

/** Every use of the acts, family after family. */
export function listStagedCases(): readonly IStagedCase[] {
  return [
    ...reachCases(), ...lineWalkCases(), ...jumpCases(), ...gazeCases(), ...oculomotorCases(), ...headGestureCases(), ...facialCases(), ...oralHabitCases(),
    ...voiceCases(), ...coSpeechCases(), ...emblemCases(), ...greetingCases(), ...feelingCases(), ...applauseCases(), ...signalCases(),
    ...restlessCases(), ...selfTouchCases(), ...emoteCases(), ...walkingStyleCases(),
    ...drillCases(), ...oneLegCases(), ...plyometricCases(), ...kneelCases(),
    ...activityCases(),
  ];
}
