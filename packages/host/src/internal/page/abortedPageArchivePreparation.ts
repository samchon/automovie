import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";

export function abortedPageArchivePreparation(): IPageArchiveOutcome {
  return { success: false, type: "run", message: "preparation aborted" };
}
