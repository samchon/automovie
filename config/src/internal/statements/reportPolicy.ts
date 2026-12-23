import { EvidenceChecker } from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import { inspectPredicateStatements } from "./inspectPredicateStatements.ts";

/** Print the refused statements of every package with an `evidence.config.ts`. */
export async function reportPolicy(): Promise<void> {
  const packages: string = path.join(fs.realpathSync.native(process.cwd()), "packages");
  const texts: Map<string, string> = new Map();
  for (const name of fs.readdirSync(packages)) {
    const root: string = path.join(packages, name);
    const config: string = path.join(root, "evidence.config.ts");
    if (!fs.existsSync(config)) continue;
    for (const problem of inspectPredicateStatements(await EvidenceChecker.analyze(config), root, texts)) {
      console.log(`packages/${name}/${problem}`);
      process.exitCode = 1;
    }
  }
}
