import type { IStagedCase } from "./IStagedCase";
import { barCases } from "./barCases";
import { barbellCases } from "./barbellCases";
import { barSetCases } from "./barSetCases";
import { benchSetCases } from "./benchSetCases";
import { conditioningCases } from "./conditioningCases";
import { danceStepCases } from "./danceStepCases";
import { floorStationCases } from "./floorStationCases";
import { jugglingCases } from "./jugglingCases";
import { legSetCases } from "./legSetCases";
import { loadedCases } from "./loadedCases";
import { machineSetCases } from "./machineSetCases";
import { matCases } from "./matCases";
import { racketCases } from "./racketCases";
import { standingSetCases } from "./standingSetCases";
import { stretchCases } from "./stretchCases";
import { struckBallCases } from "./struckBallCases";
import { throwCases } from "./throwCases";
import { trunkHoldCases } from "./trunkHoldCases";

/** Exercises, sports and fights. */
export function activityCases(): readonly IStagedCase[] {
  return [
    ...barCases(), ...barbellCases(), ...barSetCases(), ...benchSetCases(), ...conditioningCases(), ...danceStepCases(),
    ...floorStationCases(), ...jugglingCases(), ...legSetCases(), ...loadedCases(), ...machineSetCases(), ...matCases(),
    ...racketCases(), ...standingSetCases(), ...stretchCases(), ...struckBallCases(), ...throwCases(), ...trunkHoldCases(),
  ];
}
