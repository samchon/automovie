import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { IModelForm } from "../model-compiler/IModelForm";
import { sharedModelForms } from "../model-compiler/sharedModelForms";
import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import type { IEnvironmentModel } from "./IEnvironmentModel";
import type { IEnvironmentModeled } from "./IEnvironmentModeled";
import { createEnvironmentError } from "./createEnvironmentError";
import { draftEnvironmentContent } from "./draftEnvironmentContent";
import { keyEnvironmentContent } from "./keyEnvironmentContent";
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
  const drafts: Map<string, IEnvironmentDrafted> = new Map();
  const models: Map<string, IEnvironmentModeled> = new Map(
    [...memory.drafts.values()].flatMap(
      (prior: IEnvironmentDrafted): [string, IEnvironmentModeled][] => [
        ...prior.models,
      ],
    ),
  );
  const forms: Map<string, IModelForm> = sharedModelForms;
  const byEntry: Map<string, IEnvironmentDrafted> = new Map();
  for (const entry of entries) {
    const key: string = keyEnvironmentContent(memory, entry.content);
    const drafted: IEnvironmentDrafted =
      drafts.get(key) ?? memory.drafts.get(key) ?? draft(entry);
    drafts.set(key, drafted);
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
    const used: Map<string, IEnvironmentModeled> = new Map();
    const value: IEnvironmentDraft | null = draftEnvironmentContent(
      entry.content,
      {
        model: (
          source: IAutoMovieEnvironmentModelSource,
          path: string,
        ): IEnvironmentModel | null => {
          const type: unknown = source.type;
          if (type !== "compiled" && type !== "declared") {
            findings.push({
              kind: "parameter",
              axis: `${path}.type`,
              value: type,
              reason: `"${String(type)}" is no environment model source`,
              fix: 'state a "compiled" model or a "declared" declaration',
            });
            return null;
          }
          const modeled: IEnvironmentModeled = readEnvironmentModel(
            memory,
            models,
            used,
            forms,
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
