import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import type { IEnvironmentModel } from "./IEnvironmentModel";
import type { IEnvironmentModelUse } from "./IEnvironmentModelUse";
import type { IEnvironmentModeled } from "./IEnvironmentModeled";
import type { IEnvironmentTable } from "./IEnvironmentTable";
import { createEnvironmentError } from "./createEnvironmentError";
import { createEnvironmentTable } from "./createEnvironmentTable";
import { draftEnvironmentContent } from "./draftEnvironmentContent";
import { findEnvironmentValue } from "./findEnvironmentValue";
import { hashEnvironmentValue } from "./hashEnvironmentValue";
import { internEnvironmentValue } from "./internEnvironmentValue";
import { readEnvironmentModel } from "./readEnvironmentModel";

/**
 * Draft every entry's content, once for equal contents.
 *
 * @param environment The environment's id.
 * @param entries The admitted entries.
 * @param memory Gives what the last compilation drafted, and then keeps what this
 *   one uses.
 * @param errors Takes the findings of every entry under its own name.
 * @returns The drafts by entry.
 */
export function draftEnvironmentEntries(
  environment: string,
  entries: readonly IAutoMovieEnvironmentEntry[],
  memory: IEnvironmentMemory,
  errors: IAutoMovieArchetypeError[],
): Map<string, IEnvironmentDrafted> {
  const drafts: IEnvironmentTable<IEnvironmentDrafted> = createEnvironmentTable();
  const models: IEnvironmentTable<IEnvironmentModeled> = createEnvironmentTable();
  for (const bucket of memory.drafts.buckets.values())
    for (const { value: prior } of bucket)
      for (const { source, hash, modeled } of prior.models)
        internEnvironmentValue(models, source, hash, (): IEnvironmentModeled => modeled);
  const byEntry: Map<string, IEnvironmentDrafted> = new Map();
  for (const entry of entries) {
    const { content } = entry;
    const hash: number = hashEnvironmentValue(content);
    const drafted: IEnvironmentDrafted = internEnvironmentValue(
      drafts,
      content,
      hash,
      (): IEnvironmentDrafted =>
        findEnvironmentValue(memory.drafts, content, hash) ?? draft(entry),
    );
    byEntry.set(entry.id, drafted);
    for (const finding of drafted.findings)
      errors.push(
        createEnvironmentError(environment, entry.id, "content", finding),
      );
  }
  memory.drafts = drafts;
  return byEntry;

  function draft(entry: IAutoMovieEnvironmentEntry): IEnvironmentDrafted {
    const findings: IEnvironmentFinding[] = [];
    const used: IEnvironmentModelUse[] = [];
    const value: IEnvironmentDraft | null = draftEnvironmentContent(
      entry.content,
      {
        model: (
          source: IAutoMovieEnvironmentModelSource,
          path: string,
        ): IEnvironmentModel | null => {
          const modeled: IEnvironmentModeled = readEnvironmentModel(
            models,
            used,
            memory.forms,
            source,
          );
          for (const error of modeled.errors)
            findings.push(repeat(error, path));
          return modeled.model;
        },
        report: (finding: IEnvironmentFinding): void => {
          findings.push(finding);
        },
      },
    );
    return { draft: value, findings, models: used };
  }
}

/** A finding of the model compiler at the place that states the model. */
function repeat(
  error: IAutoMovieArchetypeError,
  path: string,
): IEnvironmentFinding {
  return {
    kind: error.kind,
    axis: error.axis,
    path: `${path}.${error.path}`,
    value: error.value,
    reason: error.reason,
    fix: error.fix,
    feasible: error.feasible,
    ...(error.source === undefined ? {} : { source: error.source }),
  };
}
