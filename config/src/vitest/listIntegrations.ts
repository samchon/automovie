import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import type { IIntegrationRun } from "../internal/ledger/IIntegrationRun";
import { integrationFiles } from "../internal/ledger/integrationFiles.ts";
import { planIntegrations } from "../internal/ledger/planIntegrations.ts";
import { resolveUnitWorkers } from "../internal/ledger/resolveUnitWorkers.ts";

/**
 * List the runs that together play every integration suite of the repository once.
 *
 * A member appears as soon as it has such a suite, so none waits for a list to
 * name it. The runs are sized for a machine like the present one.
 */
export function listIntegrations(repository: string): IIntegrationRun[] {
  const members: Map<string, string[]> = new Map();
  for (const root of ["config", ...fs.readdirSync(path.join(repository, "packages")).map((name) => `packages/${name}`)])
    if (fs.existsSync(path.join(repository, root, "src")))
      members.set(path.basename(root), integrationFiles(path.join(repository, root)));
  return planIntegrations(members, resolveUnitWorkers(os.availableParallelism(), process.env.UNIT_WORKERS));
}
