import type {
  IAutoMovieHumanBonePlacement,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { SceneTrack } from "../../scenes/SceneTrack";

/**
 * Prepare a read-only per-frame polygon placement extractor for synchronous
 * consumers such as {@link SceneTrack.record}.
 *
 * Uses a zero-allocation index pass when `figures` has distinct subjects and
 * `actors` matches it 1-to-1 in order; otherwise builds one lazy `Map` in a
 * single pass so permuted casts stay O(n + m) with last-wins duplicate
 * semantics identical to `new Map(actors.map((actor) => [actor.id, actor]))`.
 * Returns each actor's `polygon` slice directly without cloning per-bone
 * placement records.
 */
export function prepareTakeFigurePlacementViews(
  figures: readonly { readonly subject: string }[],
): (
  actors: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">[],
  seconds: number,
) => readonly (readonly SceneTrack.IPlacement[])[] {
  const uniqueSubjects: boolean = hasUniqueSubjects(figures);
  return (
    actors: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">[],
    seconds: number,
  ): readonly (readonly SceneTrack.IPlacement[])[] => {
    let byId:
      | Map<string, Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">>
      | undefined;
    if (!matchesOrdered(figures, actors, uniqueSubjects)) {
      byId = new Map();
      for (let i: number = 0; i < actors.length; ++i) {
        const actor = actors[i]!;
        byId.set(actor.id, actor);
      }
    }
    const out: (readonly IAutoMovieHumanBonePlacement[])[] = new Array<
      readonly IAutoMovieHumanBonePlacement[]
    >(figures.length);
    for (let i: number = 0; i < figures.length; ++i) {
      const figure = figures[i]!;
      const actor = byId === undefined ? actors[i] : byId.get(figure.subject);
      const polygon: readonly IAutoMovieHumanBonePlacement[] | null | undefined =
        actor?.polygon;
      if (polygon === null || polygon === undefined)
        throw new Error(`Missing polygon placements for ${figure.subject} at ${seconds} s.`);
      out[i] = polygon;
    }
    return out;
  };
}

function hasUniqueSubjects(figures: readonly { readonly subject: string }[]): boolean {
  const seen = new Set<string>();
  for (let i: number = 0; i < figures.length; ++i) seen.add(figures[i]!.subject);
  return seen.size === figures.length;
}

/** Check whether `actors` aligns 1-to-1 with a unique `figures` list in order. */
function matchesOrdered(
  figures: readonly { readonly subject: string }[],
  actors: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">[],
  uniqueSubjects: boolean,
): boolean {
  if (!uniqueSubjects || actors.length !== figures.length) return false;
  for (let i: number = 0; i < figures.length; ++i)
    if (actors[i]!.id !== figures[i]!.subject) return false;
  return true;
}
