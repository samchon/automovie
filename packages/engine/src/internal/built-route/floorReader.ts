import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltRoute,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltSurface,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";
import {
  prepareBuiltRouteFloor,
} from "../built-route-floor/prepareBuiltRouteFloor";
import {
  builtSpaceStatesVolume,
} from "../built-space-volume/builtSpaceStatesVolume";
import {
  prepareBuiltSpaceContainment,
} from "../built-space-volume/prepareBuiltSpaceContainment";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";
import { prepareSurfaceGround } from "../surface-ground/prepareSurfaceGround";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IConnectorGeometry } from "./IConnectorGeometry";
import type { ISpaceFloors } from "./ISpaceFloors";
import { flights } from "./flights";

/**
 * The prepared walkable surfaces of each space, built on first use and taken
 * in surface-id order, each with the obstacles staged in its space and the
 * connector runs raised above it.
 */
export function floorReader(
  environment: IAutoMovieBuiltEnvironment,
  connectors: readonly IConnectorGeometry[],
  props: IAutoMovieBuiltRoute.IProps,
): (space: string) => ISpaceFloors {
  const spaces = new Map<string, IAutoMovieBuiltSpace>();
  for (const space of environment.spaces)
    if (!spaces.has(space.id)) spaces.set(space.id, space);
  function spaceOf(id: string): IAutoMovieBuiltSpace {
    return spaces.get(id) ?? requireBuiltSpace(environment, id);
  }
  spaceOf(props.from.space);
  spaceOf(props.to.space);
  const walkable = new Set(environment.walkable);
  const surfacesBySpace = new Map<string, IAutoMovieBuiltSurface[]>();
  for (const entry of environment.surfaces) {
    if (!walkable.has(entry.surface.id)) continue;
    const own = surfacesBySpace.get(entry.space);
    if (own === undefined) surfacesBySpace.set(entry.space, [entry]);
    else own.push(entry);
  }
  const obstaclesBySpace = new Map<string, (readonly IAutoMovieVector3[])[]>();
  for (const obstacle of props.obstacles ?? []) {
    const own = obstaclesBySpace.get(obstacle.space);
    if (own === undefined) obstaclesBySpace.set(obstacle.space, [obstacle.footprint]);
    else own.push(obstacle.footprint);
  }
  const connectorsBySpace = new Map<string, IConnectorGeometry[]>();
  for (const route of connectors)
    for (const space of new Set(route.spaces)) {
      const own = connectorsBySpace.get(space);
      if (own === undefined) connectorsBySpace.set(space, [route]);
      else own.push(route);
    }
  const prepared = new Map<string, ISpaceFloors>();
  return (space: string): ISpaceFloors => {
    const known: ISpaceFloors | undefined = prepared.get(space);
    if (known !== undefined) return known;
    const record: IAutoMovieBuiltSpace = spaceOf(space);
    const floors: ISpaceFloors = { available: [], later: [] };
    prepared.set(space, floors);
    const surfaces = surfacesBySpace.get(space);
    if (surfaces === undefined) return floors;
    const bounded: boolean = builtSpaceStatesVolume(
      record,
    );
    const contains = bounded && prepareBuiltSpaceContainment(record);
    const obstacles = obstaclesBySpace.get(space) ?? [];
    const serving = connectorsBySpace.get(space) ?? [];
    for (const entry of surfaces
      .sort((a: IAutoMovieBuiltSurface, b: IAutoMovieBuiltSurface): number =>
        compareCodeUnits(a.surface.id, b.surface.id),
      )) {
      const surface: IAutoMovieSurface = entry.surface;
      const ground: (x: number, z: number) => number =
        prepareSurfaceGround(surface);
      const floor: IBuiltRouteFloor = prepareBuiltRouteFloor({
        space,
        surface,
        ground,
        flights: serving.flatMap(
          (route: IConnectorGeometry): IAutoMovieVector3[][] =>
            flights(route, ground),
        ),
        obstacles,
        radius: props.radius,
        headroom: contains
          ? (point: IAutoMovieVector3): boolean =>
              contains({
                x: point.x,
                y: ground(point.x, point.z) + props.height,
                z: point.z,
              })
          : (): boolean => true,
      });
      const availableFrom: number = surface.availableStart ?? -Infinity;
      if (availableFrom <= props.at) floors.available.push(floor);
      else floors.later.push({ floor, availableFrom });
    }
    return floors;
  };
}
