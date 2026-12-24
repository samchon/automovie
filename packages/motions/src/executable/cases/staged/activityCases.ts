import type { IStagedCase } from "./IStagedCase";
import { barCases } from "./barCases";
import { barbellCases } from "./barbellCases";
import { barSetCases } from "./barSetCases";
import { benchSetCases } from "./benchSetCases";
import { conditioningCases } from "./conditioningCases";
import { courtCases } from "./courtCases";
import { danceStepCases } from "./danceStepCases";
import { dartCases } from "./dartCases";
import { floorStationCases } from "./floorStationCases";
import { golfCases } from "./golfCases";
import { jugglingCases } from "./jugglingCases";
import { legSetCases } from "./legSetCases";
import { loadedCases } from "./loadedCases";
import { machineSetCases } from "./machineSetCases";
import { matCases } from "./matCases";
import { racketCases } from "./racketCases";
import { relayCases } from "./relayCases";
import { sportStanceCases } from "./sportStanceCases";
import { standingSetCases } from "./standingSetCases";
import { stretchCases } from "./stretchCases";
import { struckBallCases } from "./struckBallCases";
import { teamBallCases } from "./teamBallCases";
import { throwCases } from "./throwCases";
import { trunkHoldCases } from "./trunkHoldCases";

/** Exercises, sports and fights. */
export function activityCases(): readonly IStagedCase[] {
  return [
    ...barCases(), ...barbellCases(), ...barSetCases(), ...benchSetCases(), ...conditioningCases(), ...courtCases(), ...danceStepCases(), ...dartCases(),
    ...floorStationCases(), ...golfCases(), ...jugglingCases(), ...legSetCases(), ...loadedCases(), ...machineSetCases(), ...matCases(),
    ...racketCases(), ...relayCases(), ...sportStanceCases(), ...standingSetCases(), ...stretchCases(), ...struckBallCases(), ...teamBallCases(), ...throwCases(), ...trunkHoldCases(),
  ];
}
