import * as path from "node:path";

/** Name the folder that `UNIT_LEDGER` gives to the package at `root`, if it is set. */
export function unitFolder(root: string): string | undefined {
  const ledger: string | undefined = process.env.UNIT_LEDGER;
  return ledger ? path.resolve(ledger, path.basename(root)) : undefined;
}
