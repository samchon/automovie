import type { IStagedCase } from "./IStagedCase";
import { barCases } from "./barCases";
import { barbellCases } from "./barbellCases";
import { barSetCases } from "./barSetCases";
import { benchSetCases } from "./benchSetCases";
import { bladeCases } from "./bladeCases";
import { conditioningCases } from "./conditioningCases";
import { courtCases } from "./courtCases";
import { danceStepCases } from "./danceStepCases";
import { dartCases } from "./dartCases";
import { defenceCases } from "./defenceCases";
import { evadeCases } from "./evadeCases";
import { floorStationCases } from "./floorStationCases";
import { golfCases } from "./golfCases";
import { guardCases } from "./guardCases";
import { jugglingCases } from "./jugglingCases";
import { legSetCases } from "./legSetCases";
import { loadedCases } from "./loadedCases";
import { machineSetCases } from "./machineSetCases";
import { martialArtCases } from "./martialArtCases";
import { matCases } from "./matCases";
import { racketCases } from "./racketCases";
import { relayCases } from "./relayCases";
import { sportStanceCases } from "./sportStanceCases";
import { stageFightCases } from "./stageFightCases";
import { standingSetCases } from "./standingSetCases";
import { stretchCases } from "./stretchCases";
import { strikeCases } from "./strikeCases";
import { struckBallCases } from "./struckBallCases";
import { teamBallCases } from "./teamBallCases";
import { throwCases } from "./throwCases";
import { trunkHoldCases } from "./trunkHoldCases";

/** Exercises, sports and fights. */
export function activityCases(): readonly IStagedCase[] {
  return [
    ...barCases(), ...barbellCases(), ...barSetCases(), ...benchSetCases(), ...bladeCases(), ...conditioningCases(), ...courtCases(), ...danceStepCases(), ...dartCases(), ...defenceCases(), ...evadeCases(),
    ...floorStationCases(), ...golfCases(), ...guardCases(), ...jugglingCases(), ...legSetCases(), ...loadedCases(), ...machineSetCases(), ...martialArtCases(), ...matCases(),
    ...racketCases(), ...relayCases(), ...sportStanceCases(),
    ...stageFightCases(), ...standingSetCases(), ...stretchCases(), ...strikeCases(), ...struckBallCases(), ...teamBallCases(), ...throwCases(), ...trunkHoldCases(),
  ];
}
