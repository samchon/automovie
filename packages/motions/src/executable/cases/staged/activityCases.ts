import type { IStagedCase } from "./IStagedCase";
import { barCases } from "./barCases";
import { barbellCases } from "./barbellCases";
import { barSetCases } from "./barSetCases";
import { benchSetCases } from "./benchSetCases";
import { danceStepCases } from "./danceStepCases";
import { legSetCases } from "./legSetCases";
import { loadedCases } from "./loadedCases";
import { matCases } from "./matCases";
import { standingSetCases } from "./standingSetCases";
import { trunkHoldCases } from "./trunkHoldCases";

/** Exercises, sports and fights. */
export function activityCases(): readonly IStagedCase[] {
  return [
    ...barCases(), ...barbellCases(), ...barSetCases(), ...benchSetCases(), ...danceStepCases(), ...legSetCases(), ...loadedCases(), ...matCases(), ...standingSetCases(), ...trunkHoldCases(),
  ];
}
