import {
  IAutoMovieServiceNetwork,
  type IAutoMovieBuiltEnvironment,
  IAutoMovieServiceSegment,
  type IAutoMovieViolationAppendSink,
  IAutoMovieBuiltSpace,
  IAutoMovieServicePenetration,
  IAutoMovieBuiltBoundary,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBuiltEnvironment,
} from "../../architecture/AutoMovieEngineBuiltEnvironment";

/** Append the first uncovered logical-space crossing of a run. */
export function appendServiceCrossings(
  network: IAutoMovieServiceNetwork,
  environment: IAutoMovieBuiltEnvironment,
  segment: IAutoMovieServiceSegment,
  path: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const located: IAutoMovieBuiltSpace[] = environment.spaces.filter(
    (space: IAutoMovieBuiltSpace): boolean => space.cells.length > 0,
  );
  if (located.length === 0) return;
  const covered: Set<string> = new Set<string>();
  for (const id of segment.penetrations) {
    const sleeve: IAutoMovieServicePenetration | undefined =
      network.penetrations.find(
        (candidate: IAutoMovieServicePenetration): boolean =>
          candidate.id === id,
      );
    if (sleeve === undefined) continue;
    const boundary: IAutoMovieBuiltBoundary | undefined =
      environment.boundaries.find(
        (candidate: IAutoMovieBuiltBoundary): boolean =>
          candidate.id === sleeve.boundary,
      );
    if (boundary === undefined) continue;
    for (const space of boundary.spaces) covered.add(space);
  }
  function at(point: IAutoMovieVector3): Set<string> {
    return new Set(
      located
        .filter((space: IAutoMovieBuiltSpace): boolean =>
          AutoMovieEngineBuiltEnvironment.environmentContainsPoint(environment, space.id, point),
        )
        .map((space: IAutoMovieBuiltSpace): string => space.id),
    );
  }
  for (let index: number = 0; index + 1 < segment.route.length; ++index) {
    const before: Set<string> = at(segment.route[index]!);
    const after: Set<string> = at(segment.route[index + 1]!);
    const changed: string[] = [
      ...[...before].filter((id: string): boolean => !after.has(id)),
      ...[...after].filter((id: string): boolean => !before.has(id)),
    ];
    if (changed.length === 0) continue;
    if (changed.some((id: string): boolean => covered.has(id))) continue;
    out.push(
      "type",
      `${path}.penetrations`,
      `a run crossing between logical spaces ${changed.join(
        ", ",
      )} at route point ${index + 1} must cite a penetration on a boundary of one of them`,
      changed,
    );
    return;
  }
}
