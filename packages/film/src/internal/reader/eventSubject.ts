import type { IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";

export function eventSubject(
  view: Pick<IAutoMovieFilmView, "performance" | "environment">, id: string,
): { position: IAutoMovieVector3; performer: IAutoMoviePerformanceReader.ISubject | null } | null {
  const subjects: IAutoMoviePerformanceReader.ISubject[] = view.performance.performers.filter(
    (item): boolean => item.id === id || item.placement?.path[0] === id);
  if (subjects.length > 1) return null;
  if (subjects.length) return { position: subjects[0]!.root.position, performer: subjects[0]! };
  const stage: IAutoMovieFilmView["environment"] = view.environment;
  const position: IAutoMovieVector3 | undefined = stage?.placements.find((item): boolean => item.id === id)?.frame.position;
  return position ? { position, performer: null } : null;
}
