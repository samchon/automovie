import type { IHumanSkinPrepareOutcome } from "./IHumanSkinPrepareOutcome";

export function abortedHumanSkinPreparation(): IHumanSkinPrepareOutcome {
  return { success: false, type: "run", message: "preparation aborted" };
}
