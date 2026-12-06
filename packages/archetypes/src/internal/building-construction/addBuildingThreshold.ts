import { AutoMovieEngineBeat, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieBuiltConnector,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildingRectangle } from "./buildingRectangle";
import type { IBuildingAssembly } from "./IBuildingAssembly";

/**
 * Let the opening's own clear footprint bridge the wall's depth at sill
 * elevation, and join an indoor room pair through it by a passage connector.
 * Both open at `availableFrom` when it is given.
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
  availableFrom: number | undefined,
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
          AutoMovieEngineBeat.placeTransformedPoint(
            world,
            AutoMovieEngineVector3.create(point.x, 0, point.y),
          ),
      ),
      height: { kind: "constant", value: world.translation.y },
      ...(availableFrom === undefined ? {} : { availableStart: availableFrom }),
    },
  });
  assembly.environment.walkable.push(id);
  // A swinging door's passage opens with its threshold, when the leaf clears
  // the doorway, so a route planned before then finds it closed rather than
  // finding no way through at all.
  if (toRoom !== null) {
    const connector: IAutoMovieBuiltConnector = {
      id: opening,
      kind: "passage",
      from: room,
      to: `${level}/${toRoom}`,
      bidirectional: true,
      route: [-thickness / 2, thickness / 2].map(
        (z: number): IAutoMovieVector3 =>
          AutoMovieEngineBeat.placeTransformedPoint(
            world,
            AutoMovieEngineVector3.create(center, 0, z),
          ),
      ),
      width,
      clearHeight: clearance,
      elements: [],
      ...(availableFrom === undefined ? {} : { availableFrom }),
    };
    assembly.environment.connectors.push(connector);
  }
}
