import type {
  IAutoMovieFilmView,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placementMatches } from "./placementMatches";

export function eventSubject(
  view: Pick<IAutoMovieFilmView, "performance" | "environment">, id: string,
): { position: IAutoMovieVector3; performer: IAutoMoviePerformanceReader.ISubject | null; placement: string | null } | null {
  const stage: IAutoMovieFilmView["environment"] = view.environment;
  const instance = stage?.placements.find((item): boolean => item.id === id);
  const subjects: IAutoMoviePerformanceReader.ISubject[] = view.performance.performers.filter(
    (item): boolean => item.id === id || (!!instance && placementMatches(instance, item.placement)),
  );
  if (subjects.length > 1) return null;
  const performer: IAutoMoviePerformanceReader.ISubject | undefined = subjects[0];
  if (!performer)
    return instance ? { position: instance.frame.position, performer: null, placement: instance.id } : null;
  const placement: string | null = performer.placement
    ? (stage?.placements.find((item): boolean => placementMatches(item, performer.placement))?.id ?? null)
    : null;
  return { position: performer.root.position, performer, placement };
}
