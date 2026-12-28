import {
  AutoMovieGeometryPhysics,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolid,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IBoundedSolid } from "./IBoundedSolid";
import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpeningRest } from "./IPlayedOpeningRest";
import { placedSolids } from "./placedSolids";
import { reachesOpening } from "./reachesOpening";
import { visitRestingSolids } from "./visitRestingSolids";
import { wallSolids } from "./wallSolids";

/** Lazy lookup of per-opening clearance obstacles keyed by JSON-encoded opening path. */
export interface IPlayedOpenings {
  /** Every opening path installed by the space, in declared order. */
  readonly paths: readonly (readonly string[])[];

  /** Resolve and cache obstacles for the requested opening path, or return undefined if absent. */
  get(key: string): IPlayedOpening | undefined;
}

/**
 * Bind path metadata for each opening of a scene and resolve obstacles lazily per queried opening.
 *
 * A missing path performs zero fixed-wall or resting-solid preparation. Fixed wall solids are
 * prepared at most once per queried space, resting solid bounds at most once across all queried
 * openings, and repeated lookups of an opening return its cached entry directly.
 */
export function playedOpenings(
  space: Pick<IAutoMovieGeometryPartSpaceCompiled, "occurrences" | "openings" | "ways">,
  bodies: readonly IAutoMovieStagingBody[],
  fixed: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>,
): IPlayedOpenings {
  const { openings } = space;
  const paths: readonly (readonly string[])[] = openings.map((opening) => opening.path);
  if (openings.length === 0) return { paths, get: () => undefined };
  const openingByKey: Map<string, IAutoMovieGeometryPartSpaceCompiled.IOpening> = new Map();
  for (const opening of openings) openingByKey.set(JSON.stringify(opening.path), opening);
  const standsFor: Map<string, string> = new Map();
  for (const { id, replaces } of bodies)
    if (replaces !== undefined) standsFor.set(JSON.stringify(replaces.path), id);

  const preparedFixed: Map<string, readonly IBoundedSolid<IAutoMovieRigSolid>[]> = new Map();
  const fixedForSpace = (spaceKey: string): readonly IBoundedSolid<IAutoMovieRigSolid>[] => {
    let items: readonly IBoundedSolid<IAutoMovieRigSolid>[] | undefined = preparedFixed.get(spaceKey);
    if (items !== undefined) return items;
    const shapes = fixed.get(spaceKey);
    if (shapes === undefined || shapes.length === 0) {
      preparedFixed.set(spaceKey, EMPTY_FIXED);
      return EMPTY_FIXED;
    }
    const built: IBoundedSolid<IAutoMovieRigSolid>[] = [];
    for (const shape of shapes) {
      const solid: IAutoMovieRigSolid = AutoMovieKinematicsRigMaking.solid(shape, "");
      if (
        solid.kind === "terrain" ||
        solid.kind === "mesh" ||
        solid.kind === "cylinder"
      )
        continue;
      built.push({
        solid,
        bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid),
      });
    }
    preparedFixed.set(spaceKey, built);
    return built;
  };

  let resting: readonly {
    readonly id: string;
    readonly solids: readonly IBoundedSolid<IAutoMoviePhysicalShape>[];
  }[] | undefined;
  const getResting = () => {
    if (resting !== undefined) return resting;
    const collected: { id: string; solids: IBoundedSolid<IAutoMoviePhysicalShape>[] }[] = [];
    visitRestingSolids(space, (path, shapes) => {
      collected.push({
        id: path.join("/"),
        solids: shapes.map((solid) => ({
          solid,
          bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid),
        })),
      });
    });
    resting = collected;
    return resting;
  };

  const resolved: Map<string, IPlayedOpening> = new Map();
  return {
    paths,
    get(key: string): IPlayedOpening | undefined {
      const cached: IPlayedOpening | undefined = resolved.get(key);
      if (cached !== undefined) return cached;
      const opening = openingByKey.get(key);
      if (opening === undefined) return undefined;
      const { path, spacePath, compiled, modelWorldFrame } = opening;
      const body: string | null = standsFor.get(key) ?? null;
      const reaches = reachesOpening(opening);
      const rests: IPlayedOpeningRest[] = [];
      const ownSolids: IAutoMovieRigSolid[] = [
        ...wallSolids(opening, fixedForSpace(JSON.stringify(spacePath))),
        ...(body === null ? placedSolids(compiled, modelWorldFrame) : []),
      ];
      if (ownSolids.length > 0) rests.push({ id: path.join("/"), solids: ownSolids });
      for (const { id, solids } of getResting()) {
        const reaching: IAutoMoviePhysicalShape[] = [];
        for (const item of solids) if (reaches(item)) reaching.push(item.solid);
        if (reaching.length > 0) rests.push({ id, solids: reaching });
      }
      const built: IPlayedOpening = { path, body, rests };
      resolved.set(key, built);
      return built;
    },
  };
}

const EMPTY_FIXED: readonly IBoundedSolid<IAutoMovieRigSolid>[] = [];
