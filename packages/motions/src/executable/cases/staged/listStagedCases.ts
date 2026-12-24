import type { IStagedCase } from "./IStagedCase";
import { accessCases } from "./accessCases";
import { activityCases } from "./activityCases";
import { ageCases } from "./ageCases";
import { animalCareCases } from "./animalCareCases";
import { applauseCases } from "./applauseCases";
import { armWrestleCases } from "./armWrestleCases";
import { balletCases } from "./balletCases";
import { besideVehicleCases } from "./besideVehicleCases";
import { borneCases } from "./borneCases";
import { bowCases } from "./bowCases";
import { cabinCases } from "./cabinCases";
import { caneCases } from "./caneCases";
import { carCases } from "./carCases";
import { careCases } from "./careCases";
import { carryingCases } from "./carryingCases";
import { collaborationCases } from "./collaborationCases";
import { companyWayCases } from "./companyWayCases";
import { coSpeechCases } from "./coSpeechCases";
import { coupleDanceCases } from "./coupleDanceCases";
import { danceCases } from "./danceCases";
import { distressCases } from "./distressCases";
import { drillCases } from "./drillCases";
import { drumCases } from "./drumCases";
import { emblemCases } from "./emblemCases";
import { embraceCases } from "./embraceCases";
import { emoteCases } from "./emoteCases";
import { everydayCases } from "./everydayCases";
import { exchangeCases } from "./exchangeCases";
import { faceCases } from "./faceCases";
import { facialCases } from "./facialCases";
import { feelingCases } from "./feelingCases";
import { filmCrewCases } from "./filmCrewCases";
import { fingerCases } from "./fingerCases";
import { footholdCases } from "./footholdCases";
import { gazeCases } from "./gazeCases";
import { grapplingCases } from "./grapplingCases";
import { greetingCases } from "./greetingCases";
import { greetingGameCases } from "./greetingGameCases";
import { guitarCases } from "./guitarCases";
import { habitCases } from "./habitCases";
import { handlingCases } from "./handlingCases";
import { headGestureCases } from "./headGestureCases";
import { helpCases } from "./helpCases";
import { jumpCases } from "./jumpCases";
import { keyboardCases } from "./keyboardCases";
import { kneelCases } from "./kneelCases";
import { leadCases } from "./leadCases";
import { lineWalkCases } from "./lineWalkCases";
import { luggageCases } from "./luggageCases";
import { meetingCases } from "./meetingCases";
import { oculomotorCases } from "./oculomotorCases";
import { oneLegCases } from "./oneLegCases";
import { oralHabitCases } from "./oralHabitCases";
import { ownTouchCases } from "./ownTouchCases";
import { partnerTouchCases } from "./partnerTouchCases";
import { passageCases } from "./passageCases";
import { plyometricCases } from "./plyometricCases";
import { pushedCases } from "./pushedCases";
import { reachCases } from "./reachCases";
import { restCases } from "./restCases";
import { restlessCases } from "./restlessCases";
import { ridingCases } from "./ridingCases";
import { ritualCases } from "./ritualCases";
import { seatedCases } from "./seatedCases";
import { selfCases } from "./selfCases";
import { selfTouchCases } from "./selfTouchCases";
import { showcaseCases } from "./showcaseCases";
import { signalCases } from "./signalCases";
import { songCases } from "./songCases";
import { talkCases } from "./talkCases";
import { toolCases } from "./toolCases";
import { transitCases } from "./transitCases";
import { turntableCases } from "./turntableCases";
import { voiceCases } from "./voiceCases";
import { walkingStyleCases } from "./walkingStyleCases";
import { walkTogetherCases } from "./walkTogetherCases";
import { weatherCases } from "./weatherCases";
import { wheelchairCases } from "./wheelchairCases";
import { wipeCases } from "./wipeCases";
import { wornCases } from "./wornCases";

/** Every use of the acts, family after family. */
export function listStagedCases(): readonly IStagedCase[] {
  return [
    ...reachCases(), ...lineWalkCases(), ...jumpCases(), ...gazeCases(), ...oculomotorCases(), ...headGestureCases(), ...facialCases(), ...oralHabitCases(),
    ...voiceCases(), ...coSpeechCases(), ...emblemCases(), ...greetingCases(), ...feelingCases(), ...applauseCases(), ...signalCases(),
    ...restlessCases(), ...selfTouchCases(), ...emoteCases(), ...walkingStyleCases(),
    ...drillCases(), ...oneLegCases(), ...plyometricCases(), ...kneelCases(),
    ...activityCases(),
    ...cabinCases(), ...carCases(), ...luggageCases(), ...pushedCases(), ...transitCases(), ...wheelchairCases(),
    ...caneCases(), ...leadCases(), ...ridingCases(), ...besideVehicleCases(),
    ...accessCases(), ...ageCases(), ...animalCareCases(), ...careCases(), ...carryingCases(), ...companyWayCases(), ...distressCases(),
    ...everydayCases(), ...faceCases(), ...fingerCases(), ...footholdCases(), ...habitCases(), ...handlingCases(), ...helpCases(),
    ...ownTouchCases(), ...passageCases(), ...restCases(), ...ritualCases(), ...seatedCases(), ...selfCases(), ...toolCases(),
    ...turntableCases(), ...walkTogetherCases(), ...weatherCases(), ...wipeCases(), ...wornCases(),
    ...armWrestleCases(), ...borneCases(), ...bowCases(), ...collaborationCases(), ...embraceCases(), ...exchangeCases(), ...grapplingCases(),
    ...greetingGameCases(), ...meetingCases(), ...partnerTouchCases(), ...talkCases(),
    ...balletCases(), ...coupleDanceCases(), ...danceCases(), ...drumCases(), ...filmCrewCases(), ...guitarCases(), ...keyboardCases(), ...showcaseCases(), ...songCases(),
  ];
}
