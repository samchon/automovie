import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import type { IEnvironmentRun } from "./IEnvironmentRun";
import type { IEnvironmentTask } from "./IEnvironmentTask";
import { admitEnvironmentEntries } from "./admitEnvironmentEntries";
import { createEnvironmentError } from "./createEnvironmentError";
import { draftEnvironmentEntries } from "./draftEnvironmentEntries";
import { keyEnvironmentResult } from "./keyEnvironmentResult";
import { orderEnvironmentTasks } from "./orderEnvironmentTasks";
import { placeEnvironmentDraft } from "./placeEnvironmentDraft";
import { placeEnvironmentEntry } from "./placeEnvironmentEntry";
import { publishEnvironment } from "./publishEnvironment";
import { resolveEnvironmentTasks } from "./resolveEnvironmentTasks";
import { runEnvironmentTasks } from "./runEnvironmentTasks";

/**
 * Compile a place: draft each content in its own frame, put the results that
 * depend on places and on other entries in order, compute each once and join
 * them.
 *
 * @param declaration What the author states.
 * @param memory What the last compilation computed. It is brought up to date, so
 *   the next one computes only what changed.
 */
export function compileEnvironment(
  declaration: IAutoMovieEnvironmentDeclaration,
  memory: IEnvironmentMemory,
): IAutoMovieResult<IAutoMovieCompiledEnvironment, IAutoMovieError, null> {
  const { id } = declaration;
  const errors: IAutoMovieArchetypeError[] = [];
  const entries: IAutoMovieEnvironmentEntry[] = admitEnvironmentEntries(
    declaration,
    errors,
  );
  const drafts: Map<string, IEnvironmentDrafted> = draftEnvironmentEntries(
    id,
    entries,
    memory,
    errors,
  );
  if (errors.length !== 0 && drafts.size === 0)
    return { success: false, value: null, errors };

  const seed: string = String(declaration.seed ?? 0);
  const scope: string = JSON.stringify([id, seed]);
  if (memory.scope !== scope) memory.runs = new Map();
  memory.scope = scope;
  const root: IAutoMovieTransform =
    declaration.frame === undefined
      ? identity()
      : of(declaration.frame.position, declaration.frame.rotation);
  const findings: IEnvironmentFinding[] = [];
  const tasks: IEnvironmentTask[] = [];
  for (const entry of entries) {
    const draft: IEnvironmentDraft | null = drafts.get(entry.id)!.draft;
    if (draft === null) continue;
    const name: string = `${id}/${entry.id}`;
    const own: IEnvironmentTask[] = draft
      .expand({
        entry: entry.id,
        name,
        seed: deriveSeed(seed, name),
        drafted: (anchor: string): boolean => {
          const slash: number = anchor.indexOf("/");
          return (
            slash !== -1 &&
            drafts
              .get(anchor.slice(0, slash))
              ?.draft?.anchors.has(anchor.slice(slash + 1)) === true
          );
        },
        report: (finding: IEnvironmentFinding): void => {
          findings.push(finding);
        },
      })
      .map(
        (step): IEnvironmentTask => ({
          step,
          entry: entry.id,
          section: "content",
          source: draft,
        }),
      );
    const origin: string = keyEnvironmentResult("anchor", entry.id);
    const itself: IEnvironmentTask | undefined = own.find(
      ({ step }: IEnvironmentTask): boolean => step.id === origin,
    );
    const refused: IEnvironmentFinding | null = refusePlace(
      entry,
      draft,
      itself !== undefined,
    );
    if (refused !== null)
      errors.push(createEnvironmentError(id, entry.id, "place", refused));
    tasks.push(
      itself ??
        placeEnvironmentEntry(
          entry.id,
          refused === null ? (entry.place ?? {}) : {},
          root,
          draft,
        ),
      ...placeEnvironmentDraft(entry.id, draft),
      ...own.filter((task: IEnvironmentTask): boolean => task !== itself),
    );
  }

  const resolved: IEnvironmentTask[] = resolveEnvironmentTasks(
    id,
    tasks,
    new Map(
      [...drafts].map(([key, { draft, findings: found }]): [string, boolean] => [
        key,
        draft !== null && found.length === 0,
      ]),
    ),
    errors,
  );
  const order: IAutoMovieResult<
    readonly IEnvironmentTask[],
    IAutoMovieArchetypeError,
    null
  > = orderEnvironmentTasks(id, resolved, ({ step }): boolean =>
    /^(anchor|form):/.test(step.id),
  );
  if (!order.success)
    return { success: false, value: null, errors: [...errors, ...order.errors] };
  memory.runs = runEnvironmentTasks(
    id,
    order.value,
    memory.runs,
    findings,
    errors,
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  return publishEnvironment({
    id,
    anchors: select("anchor"),
    forms: select("form"),
  });

  /** The results of one kind in the order of the entries. */
  function select<Value>(kind: "anchor" | "form"): Map<string, Value> {
    const prefix: string = keyEnvironmentResult(kind, "");
    const results: Map<string, Value> = new Map();
    for (const { step } of resolved) {
      if (!step.id.startsWith(prefix)) continue;
      const run: IEnvironmentRun = memory.runs.get(step.id)!;
      results.set(step.id.slice(prefix.length), run.value as Value);
    }
    return results;
  }
}

/** Why an entry's place cannot be used, or `null`. */
function refusePlace(
  entry: IAutoMovieEnvironmentEntry,
  draft: IEnvironmentDraft,
  itself: boolean,
): IEnvironmentFinding | null {
  const { place } = entry;
  if (place === undefined) return null;
  if (itself || draft.on !== undefined)
    return {
      kind: "parameter",
      axis: "place",
      path: "on",
      value: place,
      reason: "the content already states where it stands",
      fix: "remove the place",
    };
  if (place.by === undefined || draft.anchors.has(place.by)) return null;
  return {
    kind: "affordance",
    axis: "by",
    value: place.by,
    reason: `the content has no anchor "${place.by}" of its own`,
    fix: "name one that no other entry decides",
    feasible: { kind: "alternatives", values: [...draft.anchors.keys()] },
  };
}
