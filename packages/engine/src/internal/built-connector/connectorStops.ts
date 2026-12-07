import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorLanding,
} from "@automovie/interface";

export function connectorStops(
  connector: IAutoMovieBuiltConnector,
): string[] {
  return [
    connector.from,
    ...(connector.landings ?? []).map(
      (landing: IAutoMovieConnectorLanding): string => landing.space,
    ),
    connector.to,
  ];
}
