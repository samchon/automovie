import type {
  IAutoMovieEnvironment,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { placementMatches } from "./placementMatches";

export function placedSubjects(
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  subjects: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "placement">[],
): ReadonlyMap<string, IAutoMovieEnvironment.IPlacement> {
  const result: Map<string, IAutoMovieEnvironment.IPlacement> = new Map();
  for (const subject of subjects) {
    if (!subject.placement) continue;
    const instance: IAutoMovieEnvironment.IPlacement | undefined =
      placements.find((item): boolean =>
        placementMatches(item, subject.placement),
      );
    if (instance) result.set(subject.id, instance);
  }
  return result;
}
