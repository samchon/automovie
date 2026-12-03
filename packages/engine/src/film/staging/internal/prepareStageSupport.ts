import type {
  IAutoMoviePreparedSurface,
  IAutoMovieStageSupportWindow,
  IAutoMovieStagedSetSuccess,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineSpace } from "../../../space/AutoMovieEngineSpace";
import { readSurfaceGround } from "../../../space/internal/readSurfaceGround";
import type { IStageGround } from "../IStageGround";

/*
 * Prepare each cited footprint once for actor-scoped staging and performance
 * queries.
 */
export function prepareStageSupport(
  staged: IAutoMovieStagedSetSuccess,
): readonly IStageGround[] {
  if (staged.supports === undefined) return [];

  // Each surface a window cites is prepared once, where its id enters.
  const surfaces: readonly IAutoMovieSurface[] =
    staged.scene.space?.surfaces ?? [];
  const prepared: (ISupportSurface | undefined)[] = surfaces.map(
    (): ISupportSurface | undefined => undefined,
  );
  for (const { windows } of staged.supports)
    for (const window of windows)
      for (const id of window.surfaces) {
        const place: number = surfaces.findIndex(
          (surface: IAutoMovieSurface): boolean => surface.id === id,
        );
        if (prepared[place] !== undefined) continue;
        const entry: IAutoMoviePreparedSurface =
          AutoMovieEngineSpace.prepareSurface(surfaces[place]!);
        prepared[place] = {
          start: entry.surface.availableStart ?? 0,
          contains: AutoMovieEngineSpace.prepareFootprintContains(
            entry.footprint,
          ),
          ground: readSurfaceGround.prepareSurfaceGround(entry.surface),
        };
      }
  return staged.supports.map(({ node, windows }): IStageGround => {
      const scopes: ISupportSurface[][] = windows.map(
        (window: IAutoMovieStageSupportWindow): ISupportSurface[] =>
          window.surfaces.map(
            (id: string): ISupportSurface =>
              prepared[
                surfaces.findIndex(
                  (surface: IAutoMovieSurface): boolean => surface.id === id,
                )
              ]!,
          ),
      );
      const windowStarts: number[] = windows.map(
        (window: IAutoMovieStageSupportWindow): number => window.from,
      );
      // The last window that has started, the first window for an earlier time.
      const firstAfter: (t: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          windowStarts.length,
          (index: number): number => windowStarts[index]!,
        );
      function indexAt(time: number): number {
        return Math.max(0, firstAfter(time) - 1);
      }
      const boundaries: number[] = [...windowStarts];
      scopes.forEach((scope: ISupportSurface[], i: number): void => {
        for (const entry of scope) {
          const time: number = entry.start;
          if (
            time > windowStarts[i]! &&
            time < (windowStarts[i + 1] ?? Infinity)
          )
            boundaries.push(time);
        }
      });
      return {
        node,
        boundaries: boundaries
          .sort((a: number, b: number): number => a - b)
          .filter(
            (time: number, index: number, sorted: number[]): boolean =>
              index === 0 || time !== sorted[index - 1],
          ),
        windowStarts,
        indexAt,
        at: (
          time: number,
          point: IAutoMovieVector3,
        ): number | null | undefined => {
          const scope: ISupportSurface[] = scopes[indexAt(time)]!;
          if (scope.length === 0) return undefined;
          let height: number | null = null;
          let distance: number = Infinity;
          for (const entry of scope) {
            if (time < entry.start || !entry.contains(point.x, point.z))
              continue;
            const value: number = entry.ground(point.x, point.z);
            const delta: number = Math.abs(value - point.y);
            if (delta < distance) {
              height = value;
              distance = delta;
            }
          }
          return height;
        },
      };
  });
}

/*
 * One cited surface: when it becomes available, whether it covers a plan point
 * and its ground height there.
 */
interface ISupportSurface {
  start: number;
  contains: (x: number, z: number) => boolean;
  ground: (x: number, z: number) => number;
}
