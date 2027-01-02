import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
  IAutoMovieStaging,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import { bindRidingSupports } from "./bindRidingSupports";
import { hasSpaceRide } from "./hasSpaceRide";

/**
 * Resolve default riding supports for a direct `IAutoMovieStaging` whose bodies reference
 * an environment declaring a riding `space` (#8811).
 *
 * Performs zero environment or part-space work when no body declares `replaces`, no body
 * references an `"environment"`, or no referenced environment's `space` declares `child.ride`.
 */
export function resolveStagingRidingSupports(props: {
  readonly staging: IAutoMovieStaging;
  readonly readEnvironment: (
    id: string,
    scope?: readonly IAutoMovieCompilerOwner[],
  ) => Pick<IAutoMovieEnvironmentDeclaration, "space"> | undefined;
  readonly resolveSpace: (
    space: IAutoMoviePartSpace,
  ) => IAutoMovieGeometryPartSpaceCompiled | null;
}): readonly IAutoMovieStagingRidingSupport[] {
  const { staging, readEnvironment, resolveSpace } = props;
  if (!staging.bodies.some((b) => b.replaces !== undefined && !b.fixed)) {
    return [];
  }
  const names = new Set<string>(staging.statements.map(({ id }) => id));
  const internalId = (stem: string): string => {
    let id: string = stem;
    for (let suffix = 1; names.has(id); ++suffix) id = `${stem}_${suffix}`;
    names.add(id);
    return id;
  };
  const collected: IAutoMovieStagingRidingSupport[] = [];
  const seenRiders = new Set<string>();
  for (const body of staging.bodies) {
    if (body.rig.type !== "reference" || body.rig.target !== "environment") continue;
    const decl = readEnvironment(body.rig.id, body.rig.scope);
    if (decl?.space === undefined || !hasSpaceRide(decl.space)) continue;
    const placed = resolveSpace(decl.space);
    if (placed === null || !placed.ridingPlaces?.length) continue;
    const bound = bindRidingSupports({
      bodies: staging.bodies,
      placed,
      space: decl.space,
      internalId,
    });
    for (const support of bound.supports) {
      if (seenRiders.has(support.rider)) continue;
      seenRiders.add(support.rider);
      collected.push(support);
    }
  }
  return collected;
}
