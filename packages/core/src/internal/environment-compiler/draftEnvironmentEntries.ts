import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import { ModelTable } from "../model-compiler/ModelTable";
import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import type { IEnvironmentModel } from "./IEnvironmentModel";
import type { IEnvironmentModelUse } from "./IEnvironmentModelUse";
import type { IEnvironmentModeled } from "./IEnvironmentModeled";
import { createEnvironmentError } from "./createEnvironmentError";
import { draftEnvironmentContent } from "./draftEnvironmentContent";
import { holdSuppliedEnvironmentModel } from "./holdSuppliedEnvironmentModel";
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
  const drafts: ModelTable<IEnvironmentDrafted> = new ModelTable(
    holdSuppliedEnvironmentModel,
  );
  const models: ModelTable<IEnvironmentModeled> = new ModelTable(
    holdSuppliedEnvironmentModel,
  );
  for (const { value: prior } of memory.drafts.entries())
    for (const { source, hash, modeled } of prior.models)
      if (models.find(source, hash) === undefined)
        models.add(source, hash, modeled);
  const byEntry: Map<string, IEnvironmentDrafted> = new Map();
  for (const entry of entries) {
    const { content } = entry;
    const hash: number = drafts.hash(content);
    const known: IEnvironmentDrafted | undefined = drafts.find(
      content,
      hash,
    )?.value;
    const drafted: IEnvironmentDrafted =
      known ?? memory.drafts.find(content, hash)?.value ?? draft(entry);
    if (known === undefined) drafts.add(content, hash, drafted);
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
