import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";
import {
  approachBuiltRouteFloorPoint,
} from "../built-route-floor/approachBuiltRouteFloorPoint";
import {
  holdsBuiltRouteFloorPoint,
} from "../built-route-floor/holdsBuiltRouteFloorPoint";
import type { IConnectorGeometry } from "./IConnectorGeometry";
import type { ILaterFloor } from "./ILaterFloor";
import type { IRouteNode } from "./IRouteNode";
import type { ISpaceFloors } from "./ISpaceFloors";
import type { IStopFault } from "./IStopFault";
import { earliest } from "./earliest";
import { planPlan } from "./planPlan";
import { routeAt } from "./routeAt";

/**
 * The nodes of one connector's stops that land on clear floor, recording a
 * blocker for every stop that does not.
 */
export function connectorNodes(
  geometry: IConnectorGeometry,
  floorsOf: (space: string) => ISpaceFloors,
  faults: IStopFault[],
): IRouteNode[] {
  const { connector, spaces, lengths }: IConnectorGeometry = geometry;
  const nodes: IRouteNode[] = [];
  spaces.forEach((space: string, index: number): void => {
    const at: number =
      index === 0
        ? 0
        : index === spaces.length - 1
          ? 1
          : connector.landings![index - 1]!.at;
    const point: IAutoMovieVector3 = routeAt(connector.route, lengths, at);
    const floors: ISpaceFloors = floorsOf(space);
    const holding: IBuiltRouteFloor[] = floors.available.filter(
      (floor: IBuiltRouteFloor): boolean =>
        holdsBuiltRouteFloorPoint(floor, planPlan(point)),
    );
    if (holding.length === 0) {
      const later: ILaterFloor | null = earliest(floors.later, planPlan(point));
      faults.push({
        connector,
        blocker:
          later === null
            ? { type: "landing-off-floor", connector: connector.id, space }
            : {
                type: "unavailable-landing",
                connector: connector.id,
                space,
                surface: later.floor.surface.id,
                availableFrom: later.availableFrom,
              },
      });
      return;
    }
    let low: boolean = false;
    for (const floor of holding) {
      const stand: IAutoMovieVector3 | null = approachBuiltRouteFloorPoint(
        floor,
        planPlan(point),
      );
      if (stand === null) continue;
      if (!floor.headroom(stand)) {
        low = true;
        continue;
      }
      nodes.push({
        key: `${connector.id}#${index}`,
        floor,
        point: stand,
        stop: { connector, geometry, index, at, point },
        place: -1,
        floorGroup: -1,
        connectorGroup: -1,
      });
      return;
    }
    faults.push({
      connector,
      blocker: low
        ? { type: "low-landing", connector: connector.id, space }
        : { type: "cramped-landing", connector: connector.id, space },
    });
  });
  return nodes;
}
