import type {
  IAutoMovieDerivedArtifact,
  IAutoMovieDesignImpact,
  IAutoMovieDesignLineage,
  IAutoMovieDesignSubject,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { requireValidDesignLineage } from "./requireValidDesignLineage";

export function designLineageImpact(
  lineage: IAutoMovieDesignLineage,
  changed: readonly string[],
): IAutoMovieDesignImpact {
  requireValidDesignLineage(lineage);
  const derivedIds: Set<string> = new Set(
    lineage.derived.map(
      (artifact: IAutoMovieDerivedArtifact): string => artifact.id,
    ),
  );
  const known: Set<string> = new Set([
    ...lineage.subjects.map(
      (subject: IAutoMovieDesignSubject): string => subject.id,
    ),
    ...derivedIds,
  ]);
  for (const id of changed)
    if (!known.has(id))
      throw new Error(
        `design lineage "${lineage.id}" has no identity "${id}" to trace`,
      );
  const dependents: Map<string, string[]> = new Map();
  for (const artifact of lineage.derived)
    for (const input of artifact.inputs) {
      const list: string[] | undefined = dependents.get(input);
      if (list === undefined) dependents.set(input, [artifact.id]);
      else list.push(artifact.id);
    }
  const visited: Set<string> = new Set(changed);
  const queue: string[] = [...visited];
  for (let index: number = 0; index < queue.length; ++index)
    for (const dependent of dependents.get(queue[index]!) ?? [])
      if (!visited.has(dependent)) {
        visited.add(dependent);
        queue.push(dependent);
      }
  const invalidated: string[] = queue
    .filter((id: string): boolean => derivedIds.has(id))
    .sort(compareCodeUnits);
  return {
    changed: [...new Set(changed)].sort(compareCodeUnits),
    invalidated,
    unaffected: [...derivedIds]
      .filter((id: string): boolean => !visited.has(id))
      .sort(compareCodeUnits),
  };
}
