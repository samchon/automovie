import type { TestModule } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";

/** Name Vitest's state as the ledger does. */
export function translateState(
  state: ReturnType<TestModule["state"]>,
): IUnitRow["state"] {
  return state === "pending" || state === "queued" ? "not run" : state;
}
