import type {
  IAutoMovieHumanBonePlacement,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { SceneTrack } from "../../scenes/SceneTrack";

/**
 * Prepare a per-frame polygon placement extractor for a fixed figure list.
 *
 * Uses a zero-allocation index pass when `figures` has distinct subjects and
 * `actors` matches it 1-to-1 in order; otherwise builds one lazy `Map` in a
 * single pass so permuted casts stay O(n + m) with last-wins duplicate
 * semantics identical to `new Map(actors.map((actor) => [actor.id, actor]))`.
 */
export function prepareTakeFigurePlacements(
  figures: readonly { readonly subject: string }[],
): (
  actors: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">[],
  seconds: number,
) => SceneTrack.IPlacement[][] {
  const uniqueSubjects: boolean =
    new Set(figures.map((figure): string => figure.subject)).size === figures.length;
  return (
    actors: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">[],
    seconds: number,
  ): SceneTrack.IPlacement[][] => {
    let byId:
      | Map<string, Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">>
      | undefined;
    if (!matchesOrdered(figures, actors, uniqueSubjects)) {
      byId = new Map();
      for (const actor of actors) byId.set(actor.id, actor);
    }
    return figures.map(
      (figure, index: number): SceneTrack.IPlacement[] => {
        const actor = byId === undefined ? actors[index] : byId.get(figure.subject);
        const polygon: readonly IAutoMovieHumanBonePlacement[] | null | undefined =
          actor?.polygon;
        if (polygon === null || polygon === undefined)
          throw new Error(`Missing polygon placements for ${figure.subject} at ${seconds} s.`);
        return polygon.map((placement): SceneTrack.IPlacement => ({
          bone: placement.bone,
          position: { ...placement.position },
          rotation: { ...placement.rotation },
        }));
      },
    );
  };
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
