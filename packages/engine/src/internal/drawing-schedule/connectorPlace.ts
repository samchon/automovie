import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConnectorLanding,
  IAutoMovieDrawingConnectorPlace,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { buildingOfAny } from "./buildingOfAny";

/*
 * Where a connector is: every region its declared stops stand in, ends and
 * landings alike, the rule `builtEnvironmentSpaceConnectors` follows from the
 * other direction.
 *
 * Deduplicate from/landing/to space ids and sort them before the
 * shared-building query. Work is stop sorting plus the building lookups; the
 * caller owns the new stop list and place record, with no retained connector
 * state.
 */
export function connectorPlace(
  environment: IAutoMovieBuiltEnvironment,
  connector: IAutoMovieBuiltConnector,
): IAutoMovieDrawingConnectorPlace {
  const stops: string[] = [
    ...new Set([
      connector.from,
      ...(connector.landings ?? []).map(
        (landing: IAutoMovieConnectorLanding): string => landing.space,
      ),
      connector.to,
    ]),
  ].sort(compareCodeUnits);
  return {
    kind: "connector",
    building: buildingOfAny(environment, stops),
    stops,
  };
}
