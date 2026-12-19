import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { IEnvironmentNeed } from "./IEnvironmentNeed";
import type { IEnvironmentTask } from "./IEnvironmentTask";
import { createEnvironmentError } from "./createEnvironmentError";

/**
 * Report every reference to a result that no entry makes.
 *
 * The step that names it is refused, and so is all that reads that step. An entry
 * whose content was refused is not reported again by those that stand on it.
 *
 * @param environment The environment's id.
 * @param tasks Every step.
 * @param entries Whether each entry's content was drafted without a finding, by
 *   its id.
 * @param errors Takes the findings.
 * @returns The steps, whose needs are now all among them.
 */
export function resolveEnvironmentTasks(
  environment: string,
  tasks: readonly IEnvironmentTask[],
  entries: ReadonlyMap<string, boolean>,
  errors: IAutoMovieArchetypeError[],
): IEnvironmentTask[] {
  const known: Set<string> = new Set(
    tasks.map(({ step }: IEnvironmentTask): string => step.id),
  );
  // Several results of one entry can read what the author states once: the
  // targets reported by entry and by the path that states them.
  const reported: Map<string, Map<string, Set<string>>> = new Map();
  return tasks.map((task: IEnvironmentTask): IEnvironmentTask => {
    const missing: IEnvironmentNeed[] = task.step.needs.filter(
      ({ id }: IEnvironmentNeed): boolean => !known.has(id),
    );
    if (missing.length === 0) return task;
    for (const need of missing) {
      const split: number = need.id.indexOf(":");
      const kind: string = need.id.slice(0, split + 1);
      const target: string = need.id.slice(split + 1);
      const owner: string = target.split("/", 1)[0]!;
      if (entries.get(owner) === false) continue;
      const paths: Map<string, Set<string>> =
        reported.get(task.entry) ?? new Map();
      reported.set(task.entry, paths);
      const targets: Set<string> = paths.get(need.path) ?? new Set();
      paths.set(need.path, targets);
      if (targets.has(target)) continue;
      targets.add(target);
      const scope: string = entries.has(owner) ? `${kind}${owner}` : kind;
      errors.push(
        createEnvironmentError(environment, task.entry, task.section, {
          kind: "affordance",
          axis: need.path,
          value: target,
          reason: entries.has(owner)
            ? `"${owner}" has no ${kind.slice(0, -1)} "${target}"`
            : `no entry is named "${owner}"`,
          fix: "name one of the listed ones",
          feasible: {
            kind: "alternatives",
            values: entries.has(owner)
              ? [...known]
                  .filter(
                    (id: string): boolean =>
                      id === scope || id.startsWith(`${scope}/`),
                  )
                  .map((id: string): string => id.slice(kind.length))
              : [...entries.keys()],
          },
        }),
      );
    }
    return {
      ...task,
      source: REFUSED,
      step: { id: task.step.id, needs: [], run: (): undefined => undefined },
    };
  });
}

/** The source of a step that names what is not there. */
const REFUSED: symbol = Symbol("refused");
