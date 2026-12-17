import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";

/** Check the declared fracture sets against the builder's existing inventory. */
export function admitBuilderFractures(
  sets: readonly AutoMovieArchetypeFracture.ISet[],
  existing: readonly AutoMovieArchetypeFracture.ISet[],
  parts: readonly IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
): void {
  const named: Set<string> = new Set(
    existing.flatMap(
      (s: AutoMovieArchetypeFracture.ISet): readonly string[] => s.parts,
    ),
  );
  const ids: Set<string> = new Set(
    existing.map((s: AutoMovieArchetypeFracture.ISet): string => s.id),
  );
  const carried: Set<string> = new Set(
    existing.flatMap(
      (s: AutoMovieArchetypeFracture.ISet): readonly string[] =>
        s.affordances ?? [],
    ),
  );
  for (const set of sets) {
    if (ids.has(set.id))
      throw new Error(`fracture set ${set.id} is declared twice`);
    if (set.parts.length === 0)
      throw new Error(`fracture set ${set.id} carries no part`);
    ids.add(set.id);
    for (const part of set.parts) {
      if (
        !parts.some(
          (p: IAutoMovieModelPart): boolean => p.id === part,
        )
      )
        throw new Error(
          `fracture set ${set.id} names the unrecorded part ${part}`,
        );
      if (named.has(part))
        throw new Error(
          `fracture set ${set.id} names ${part}, which a set already carries`,
        );
      named.add(part);
    }
    for (const contact of set.affordances ?? []) {
      if (
        !affordances.some(
          (a: IAutoMovieAffordance): boolean => a.id === contact,
        )
      )
        throw new Error(
          `fracture set ${set.id} carries the undeclared affordance ${contact}`,
        );
      if (carried.has(contact))
        throw new Error(
          `fracture set ${set.id} carries ${contact}, which a set already carries`,
        );
      carried.add(contact);
    }
  }
}
