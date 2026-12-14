import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";

import { connectorStops } from "../built-connector/connectorStops";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

export function environmentSpaceConnectors(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): IAutoMovieBuiltConnector[] {
  requireBuiltSpace(environment, spaceId);
  return environment.connectors.filter(
    (connector: IAutoMovieBuiltConnector): boolean =>
      connectorStops(connector).includes(spaceId),
  );
}
