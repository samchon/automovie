import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
} from "@automovie/interface";
import { connectorStops } from "../built-connector/connectorStops";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

export function environmentAdjacentSpaces(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): string[] {
  const space: IAutoMovieBuiltSpace = requireBuiltSpace(
    environment,
    spaceId,
  );
  const adjacent: string[] = [];
  for (const boundary of environment.boundaries)
    if (boundary.spaces.includes(space.id))
      for (const candidate of boundary.spaces)
        if (candidate !== space.id && !adjacent.includes(candidate))
          adjacent.push(candidate);
  for (const connector of environment.connectors) {
    const stops: string[] = connectorStops(connector);
    const here: number = stops.indexOf(space.id);
    if (here === -1) continue;
    stops.forEach((stop: string, index: number): void => {
      if (
        index !== here &&
        (connector.bidirectional || index > here) &&
        !adjacent.includes(stop)
      )
        adjacent.push(stop);
    });
  }
  return adjacent;
}
