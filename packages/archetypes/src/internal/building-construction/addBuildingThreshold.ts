import { AutoMovieCoreBeat, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieBuiltConnector,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBuildingAssembly } from "./IBuildingAssembly";
import { buildingRectangle } from "./buildingRectangle";

/**
 * Let the opening's own clear footprint bridge the wall's depth at sill
 * elevation, and join an indoor room pair through it by a passage connector.
 */
export function addBuildingThreshold(
  assembly: IBuildingAssembly,
  opening: string,
  level: string,
  fromRoom: string,
  toRoom: string | null,
  world: IAutoMovieTransform,
  thickness: number,
  width: number,
  center: number,
  clearance: number,
): void {
  const id: string = `${assembly.environment.id}/${opening}/threshold`;
  const room: string = `${level}/${fromRoom}`;
  assembly.environment.surfaces.push({
    space: room,
    surface: {
      id,
      kind: "floor",
      polygon: buildingRectangle(
        center - width / 2,
        -thickness / 2,
        width,
        thickness,
      ).map(
        (point: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
          AutoMovieCoreBeat.placeTransformedPoint(
            world,
            AutoMovieCoreVector3.create(point.x, 0, point.y),
          ),
      ),
      height: { kind: "constant", value: world.translation.y },
    },
  });
  assembly.environment.walkable.push(id);
  if (toRoom !== null) {
    const connector: IAutoMovieBuiltConnector = {
      id: opening,
      kind: "passage",
      from: room,
      to: `${level}/${toRoom}`,
      bidirectional: true,
      route: [-thickness / 2, thickness / 2].map(
        (z: number): IAutoMovieVector3 =>
          AutoMovieCoreBeat.placeTransformedPoint(
            world,
            AutoMovieCoreVector3.create(center, 0, z),
          ),
      ),
      width,
      clearHeight: clearance,
      elements: [],
    };
    assembly.environment.connectors.push(connector);
  }
}
