import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltRoute,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";
import {
  isBuiltRouteFloorSweepClear,
} from "../built-route-floor/isBuiltRouteFloorSweepClear";
import {
  liftBuiltRouteFloorPoint,
} from "../built-route-floor/liftBuiltRouteFloorPoint";
import type { IRouteLeg } from "./IRouteLeg";
import { builtRouteSimplify } from "./builtRouteSimplify";
import { distinct } from "./distinct";

/**
 * Simplify one stretch and raise it to world heights.
 */
export function realizeLeg(
  leg: IRouteLeg,
  tolerance: number,
  radius: number,
): IAutoMovieBuiltRoute.ILeg {
  if (leg.type === "floor") {
    const floor: IBuiltRouteFloor = leg.floor;
    return {
      type: "floor",
      space: floor.space,
      surface: floor.surface.id,
      waypoints: distinct(
        builtRouteSimplify(
          leg.path,
          tolerance,
          (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
            isBuiltRouteFloorSweepClear(floor, a, b),
        ).map(
          (point: IAutoMovieVector3): IAutoMovieVector3 =>
            liftBuiltRouteFloorPoint(floor, point),
        ),
      ),
    };
  }
  const connector: IAutoMovieBuiltConnector = leg.from.stop!.connector;
  // Inside a connector the disc may drift sideways by the width it has to
  // spare, and no further, whatever tolerance the writer allows.
  const margin: number = leg.span.width / 2 - radius;
  return {
    type: "connector",
    connector: connector.id,
    kind: connector.kind,
    from: leg.from.floor.space,
    to: leg.to.floor.space,
    waypoints: builtRouteSimplify(
      distinct([
        liftBuiltRouteFloorPoint(leg.from.floor, leg.from.point),
        ...leg.span.points,
        liftBuiltRouteFloorPoint(leg.to.floor, leg.to.point),
      ]),
      Math.min(tolerance, margin),
      (): boolean => true,
    ),
  };
}
