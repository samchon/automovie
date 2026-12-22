import * as fs from "node:fs";
import * as path from "node:path";
import { BaseSequencer, type TestSequencerConstructor, type TestSpecification } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { JsonLines } from "./JsonLines";
import { relativeFile } from "./relativeFile";

/**
 * Select the files that still have no verdict in the case ledger at `folder`.
 *
 * Vitest cuts its shard before it sorts, so every worker of a run sees the same
 * shard. The first one writes that selection down.
 */
export function createCaseSequencer(folder: string): TestSequencerConstructor {
  return class extends BaseSequencer {
    override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
      const sorted: TestSpecification[] = await super.sort(files);
      const ledger: string = path.join(folder, "units.jsonl");
      const name = ({ project, moduleId }: TestSpecification): string =>
        relativeFile(project.config.root, moduleId);
      const rows: IUnitRow[] = JsonLines.read<IUnitRow>(ledger);
      if (rows.length === 0) {
        fs.mkdirSync(folder, { recursive: true });
        for (const file of sorted)
          JsonLines.append(ledger, { file: name(file), state: "not run" } satisfies IUnitRow);
        return sorted;
      }
      const ended: Set<string> = new Set(
        rows
          .filter(({ id, state }) => id === undefined && state !== "not run")
          .map(({ file }): string => file),
      );
      return sorted.filter((file): boolean => !ended.has(name(file)));
    }
  };
}
