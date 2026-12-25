import * as path from "node:path";

/** The folder that holds the case records of the package at `root`. */
export function caseLedger(root: string): string {
  const folder: string | undefined = process.env.CASE_LEDGER;
  if (!folder)
    throw new Error("Run a case suite through its package's test:cases script.");
  return path.resolve(folder, path.basename(root));
}
