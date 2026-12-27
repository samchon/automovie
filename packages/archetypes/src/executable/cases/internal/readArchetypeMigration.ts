import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { IArchetypeBaselineManifest } from "./IArchetypeBaselineManifest";
import type { IArchetypeMigrationDestination } from "./IArchetypeMigrationDestination";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";

/** Reads the tracked records of the catalog's migration beside this file. */
export function readArchetypeMigration(): {
  readonly baseline: IArchetypeBaselineManifest;
  readonly inventory: readonly IArchetypeMigrationEntry[];
  readonly destinations: readonly IArchetypeMigrationDestination[];
} {
  const read = (name: string): unknown =>
    JSON.parse(readFileSync(join(__dirname, name), "utf8"));
  return {
    baseline: read("archetypeBaseline.json") as IArchetypeBaselineManifest,
    inventory: read(
      "archetypeInventory.json",
    ) as readonly IArchetypeMigrationEntry[],
    destinations: read(
      "archetypeDestinations.json",
    ) as readonly IArchetypeMigrationDestination[],
  };
}
