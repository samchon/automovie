import type { IStagedCase } from "./IStagedCase";
import { adHocSurfaceCases } from "./adHocSurfaceCases";
import { aidWalkCases } from "./aidWalkCases";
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
import { gaitCases } from "./gaitCases";
import { floorStationCases } from "./floorStationCases";
import { golfCases } from "./golfCases";
import { guardCases } from "./guardCases";
import { hazardCases } from "./hazardCases";
import { jugglingCases } from "./jugglingCases";
import { legSetCases } from "./legSetCases";
import { loadedCases } from "./loadedCases";
import { locomotionCases } from "./locomotionCases";
import { machineSetCases } from "./machineSetCases";
import { martialArtCases } from "./martialArtCases";
import { matCases } from "./matCases";
import { racketCases } from "./racketCases";
import { relayCases } from "./relayCases";
import { sportCases } from "./sportCases";
import { sportStanceCases } from "./sportStanceCases";
import { stageFightCases } from "./stageFightCases";
import { standingSetCases } from "./standingSetCases";
import { stretchCases } from "./stretchCases";
import { strikeCases } from "./strikeCases";
import { struckBallCases } from "./struckBallCases";
import { teamBallCases } from "./teamBallCases";
import { terrainCases } from "./terrainCases";
import { throwCases } from "./throwCases";
import { trunkHoldCases } from "./trunkHoldCases";

/** Exercises, sports, fights and ways over the ground. */
export function activityCases(): readonly IStagedCase[] {
  return [
    ...adHocSurfaceCases(), ...aidWalkCases(), ...barCases(), ...barbellCases(), ...barSetCases(), ...benchSetCases(), ...bladeCases(), ...conditioningCases(), ...courtCases(), ...danceStepCases(), ...dartCases(), ...defenceCases(), ...evadeCases(),
    ...floorStationCases(), ...gaitCases(), ...golfCases(), ...guardCases(), ...hazardCases(), ...jugglingCases(), ...legSetCases(), ...loadedCases(), ...locomotionCases(), ...machineSetCases(), ...martialArtCases(), ...matCases(),
    ...racketCases(), ...relayCases(), ...sportCases(), ...sportStanceCases(),
    ...stageFightCases(), ...standingSetCases(), ...stretchCases(), ...strikeCases(), ...struckBallCases(), ...teamBallCases(), ...terrainCases(), ...throwCases(), ...trunkHoldCases(),
  ];
}
