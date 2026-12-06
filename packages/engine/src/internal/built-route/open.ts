import type { IAutoMovieBuiltConnector } from "@automovie/interface";

/**
 * Is the connector open at the planned second?
 */
export function open(connector: IAutoMovieBuiltConnector, at: number): boolean {
  return (connector.availableFrom ?? -Infinity) <= at;
}
