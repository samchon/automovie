import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieError,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import type { IView } from "../IView";
import type { IPlayedOpening } from "./IPlayedOpening";
import { placedSolids } from "./placedSolids";
import { reachesOpening } from "./reachesOpening";
import { wallSolids } from "./wallSolids";

/**
 * Collect what stands in the way at each opening of a scene, by the path of the opening as JSON.
 *
 * That is the wall, the model that fills the hole and each placed part that reaches into it, unless
 * a body stands for it. Only the layouts whose walls hold an opening are compiled.
 */
export function playedOpenings(
  { environment }: Pick<IView, "environment">,
  { occurrences, openings, layouts }: IAutoMovieGeometryPartSpaceCompiled,
  bodies: readonly IAutoMovieStagingBody[],
): {
  readonly openings: ReadonlyMap<string, IPlayedOpening>;
  readonly errors: readonly IAutoMovieError[];
  readonly warnings: readonly IAutoMovieError[];
} {
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const standsFor: ReadonlyMap<string, string> = new Map(
    bodies.flatMap(({ id, replaces }) =>
      replaces === undefined ? [] : [[JSON.stringify(replaces.path), id] as const],
    ),
  );
  const holders: ReadonlySet<string> = new Set(
    openings.map(({ spacePath }) => JSON.stringify(spacePath)),
  );
  const fixed: Map<string, readonly IAutoMovieEnvironmentCollisionShape[]> = new Map();
  for (const { path, layout } of layouts) {
    const key: string = JSON.stringify(path);
    if (!holders.has(key)) continue;
    const compiled = environment.compile(layout);
    const world = compiled.value && environment.collisionWorld(compiled.value);
    for (const one of [compiled, ...(world === null ? [] : [world])]) {
      if (!one.success) errors.push(...one.errors);
      if (one.warnings) warnings.push(...one.warnings);
    }
    fixed.set(key, world?.value?.anchored ?? []);
  }
  const resting = (openings.length === 0 ? [] : occurrences)
    .filter(({ activeStatic }) => activeStatic)
    .map(({ path, compiled, worldFrame }) => ({
      id: path.join("/"),
      solids: placedSolids(compiled, worldFrame),
    }));
  return {
    errors,
    warnings,
    openings: new Map(
      openings.map((opening) => {
        const { path, spacePath, compiled, modelWorldFrame } = opening;
        const key: string = JSON.stringify(path);
        const body: string | null = standsFor.get(key) ?? null;
        const reaches = reachesOpening(opening);
        const rests: readonly IPlayedOpening.IRest[] = [
          {
            id: path.join("/"),
            solids: [
              ...wallSolids(opening, fixed.get(JSON.stringify(spacePath)) ?? []),
              ...(body === null ? placedSolids(compiled, modelWorldFrame) : []),
            ],
          },
          ...resting.map(({ id, solids }) => ({ id, solids: solids.filter(reaches) })),
        ];
        return [
          key,
          { path, body, rests: rests.filter(({ solids }) => solids.length > 0) },
        ];
      }),
    ),
  };
}
