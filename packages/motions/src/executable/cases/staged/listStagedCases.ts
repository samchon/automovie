import type { IStagedCase } from "./IStagedCase";
import { gazeCases } from "./gazeCases";
import { jumpCases } from "./jumpCases";
import { lineWalkCases } from "./lineWalkCases";
import { oculomotorCases } from "./oculomotorCases";
import { reachCases } from "./reachCases";

/** Every use of the acts, family after family. */
export function listStagedCases(): readonly IStagedCase[] {
  return [...reachCases(), ...lineWalkCases(), ...jumpCases(), ...gazeCases(), ...oculomotorCases()];
}
