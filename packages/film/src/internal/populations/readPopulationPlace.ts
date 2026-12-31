import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { ridingPathId } from "../reader/ridingPathId";

/**
 * Read what crowds can stand on in a published environment.
 *
 * Each part is asked for once, when the first crowd needs it, so a crowd that keeps
 * its own layout asks for nothing.
 *
 * @param tell Takes each finding of the environment about a part that was asked for.
 */
export function readPopulationPlace(
  request: Pick<IAutoMovieCompilerRequest, "environment">,
  environment: IAutoMovieCompiledEnvironment,
  tell: (finding: IAutoMovieCompilerFinding) => void,
): readPopulationPlace.IPlace {
  function take<Value>(
    result: IAutoMovieResult<Value, IAutoMovieCompilerFinding, Value | null>,
  ): Value | null {
    for (const finding of [...(result.success ? [] : result.errors), ...(result.warnings ?? [])])
      tell(finding);
    return result.value;
  }
  let anchors: ReadonlyMap<string, IAutoMovieEnvironmentAnchor> | undefined;
  let ground: readPopulationPlace.IGround | undefined;
  let graph: IAutoMovieEnvironmentRouteGraph | null | undefined;
  return {
    anchors(): ReadonlyMap<string, IAutoMovieEnvironmentAnchor> {
      anchors ??= new Map(
        (take(request.environment.anchors(environment)) ?? []).map((anchor) => [
          ridingPathId(anchor.path),
          anchor,
        ]),
      );
      return anchors;
    },
    ground(): readPopulationPlace.IGround {
      if (ground) return ground;
      const world: IAutoMovieEnvironmentCollisionWorld | null =
        take(request.environment.collisionWorld(environment));
      const surfaces: IAutoMovieWorldSurface[] = [];
      const pierced: string[] = [];
      for (const { id, geometry } of world?.anchored ?? []) {
        if (geometry.kind !== "ground") continue;
        surfaces.push({
          id,
          polygon: geometry.boundary.map(({ x, z }) => ({ x, z })),
          height: geometry.rule,
          walkable: true,
        });
        if (geometry.holes.length > 0) pierced.push(id);
      }
      ground = { surfaces, pierced };
      return ground;
    },
    ways(names): ReadonlyMap<string, readonly IAutoMovieVector3[]> {
      const ways: Map<string, readonly IAutoMovieVector3[]> = new Map();
      if (names.size === 0) return ways;
      graph ??= take(request.environment.routeGraph(environment));
      for (const { connectorId, sections } of graph?.links ?? []) {
        // The way back of a two-way link has the same id and the same line.
        if (!names.has(connectorId) || ways.has(connectorId)) continue;
        const points: IAutoMovieVector3[] = [];
        for (const section of sections)
          for (const point of section.points) {
            const last: IAutoMovieVector3 | undefined = points.at(-1);
            if (last?.x !== point.x || last.z !== point.z) points.push(point);
          }
        ways.set(connectorId, points);
      }
      return ways;
    },
  };
}

export namespace readPopulationPlace {
  export interface IPlace {
    /** Anchors at rest by their escaped path, in the order of the environment. */
    anchors(): ReadonlyMap<string, IAutoMovieEnvironmentAnchor>;
    ground(): IGround;

    /** World centrelines of the named connectors. A name without one is absent. */
    ways(names: ReadonlySet<string>): ReadonlyMap<string, readonly IAutoMovieVector3[]>;
  }

  export interface IGround {
    /** The exact ground of the environment, each patch within its outer boundary. */
    readonly surfaces: readonly IAutoMovieWorldSurface[];

    /** Ids of the patches with openings, which a world surface cannot state. */
    readonly pierced: readonly string[];
  }
}
