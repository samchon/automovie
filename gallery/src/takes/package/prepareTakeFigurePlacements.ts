import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import type { SceneTrack } from "../../scenes/SceneTrack";
import { prepareTakeFigurePlacementViews } from "./prepareTakeFigurePlacementViews";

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
  const resolveViews = prepareTakeFigurePlacementViews(figures);
  return (
    actors: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">[],
    seconds: number,
  ): SceneTrack.IPlacement[][] => {
    const polygons = resolveViews(actors, seconds);
    const out: SceneTrack.IPlacement[][] = new Array<SceneTrack.IPlacement[]>(polygons.length);
    for (let i: number = 0; i < polygons.length; ++i) {
      const polygon = polygons[i]!;
      const copied: SceneTrack.IPlacement[] = new Array<SceneTrack.IPlacement>(polygon.length);
      for (let j: number = 0; j < polygon.length; ++j) {
        const placement = polygon[j]!;
        copied[j] = {
          bone: placement.bone,
          position: { x: placement.position.x, y: placement.position.y, z: placement.position.z },
          rotation: {
            x: placement.rotation.x,
            y: placement.rotation.y,
            z: placement.rotation.z,
            w: placement.rotation.w,
          },
        };
      }
      out[i] = copied;
    }
    return out;
  };
}
