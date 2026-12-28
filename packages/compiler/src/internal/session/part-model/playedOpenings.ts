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

/**
 * Collect what stands in the way at each opening of a scene, by the path of the opening as JSON.
 *
 * Each resting and wall solid prepares its bounds evaluator once for all openings in the space,
 * avoiding repeated per-opening preparation when multiple openings share the same surroundings.
 */
export function playedOpenings(
  space: Pick<IAutoMovieGeometryPartSpaceCompiled, "occurrences" | "openings" | "ways">,
  bodies: readonly IAutoMovieStagingBody[],
  fixed: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>,
): ReadonlyMap<string, IPlayedOpening> {
  const { openings } = space;
  if (openings.length === 0) return new Map();
  const standsFor: ReadonlyMap<string, string> = new Map(
    bodies.flatMap(({ id, replaces }) =>
      replaces === undefined ? [] : [[JSON.stringify(replaces.path), id] as const],
    ),
  );
  const preparedFixed: Map<string, readonly IBoundedSolid<IAutoMovieRigSolid>[]> = new Map();
  for (const [key, shapes] of fixed) {
    const items: IBoundedSolid<IAutoMovieRigSolid>[] = [];
    for (const shape of shapes) {
      const solid: IAutoMovieRigSolid = AutoMovieKinematicsRigMaking.solid(shape, "");
      if (
        solid.kind === "terrain" ||
        solid.kind === "mesh" ||
        solid.kind === "cylinder"
      )
        continue;
      items.push({
        solid,
        bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid),
      });
    }
    preparedFixed.set(key, items);
  }
  const resting: { id: string; solids: IBoundedSolid<IAutoMoviePhysicalShape>[] }[] = [];
  visitRestingSolids(space, (path, shapes) => {
    resting.push({
      id: path.join("/"),
      solids: shapes.map((solid) => ({
        solid,
        bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid),
      })),
    });
  });
  return new Map(
    openings.map((opening) => {
      const { path, spacePath, compiled, modelWorldFrame } = opening;
      const key: string = JSON.stringify(path);
      const body: string | null = standsFor.get(key) ?? null;
      const reaches = reachesOpening(opening);
      const rests: readonly IPlayedOpeningRest[] = [
        {
          id: path.join("/"),
          solids: [
            ...wallSolids(opening, preparedFixed.get(JSON.stringify(spacePath)) ?? []),
            ...(body === null ? placedSolids(compiled, modelWorldFrame) : []),
          ],
        },
        ...resting.map(({ id, solids }) => ({
          id,
          solids: solids.filter(reaches).map(({ solid }) => solid),
        })),
      ];
      return [
        key,
        { path, body, rests: rests.filter(({ solids }) => solids.length > 0) },
      ];
    }),
  );
}
