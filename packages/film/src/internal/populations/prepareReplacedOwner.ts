import type { IAutoMovieEnvironment } from "@automovie/interface";

/**
 * Prepare the search for the placement that carries a path of an environment.
 *
 * @param placements The placements that bodies of a staging stand for.
 * @returns A reader of the innermost of them that a path names or lies in, or null.
 */
export function prepareReplacedOwner(
  placements: readonly IAutoMovieEnvironment.IPlacement[],
): (path: readonly string[]) => IAutoMovieEnvironment.IPlacement | null {
  const byPath: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement> = new Map(
    placements.map((placement) => [JSON.stringify(placement.path), placement]),
  );
  return (path): IAutoMovieEnvironment.IPlacement | null => {
    if (byPath.size === 0) return null;
    for (let length: number = path.length; length > 0; --length) {
      const placement: IAutoMovieEnvironment.IPlacement | undefined =
        byPath.get(JSON.stringify(path.slice(0, length)));
      if (placement) return placement;
    }
    return null;
  };
}
