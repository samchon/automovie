import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";

export function requireConnector(
  environment: IAutoMovieBuiltEnvironment,
  connectorId: string,
): IAutoMovieBuiltConnector {
  const connector: IAutoMovieBuiltConnector | undefined =
    environment.connectors.find(
      (candidate: IAutoMovieBuiltConnector): boolean =>
        candidate.id === connectorId,
    );
  if (connector === undefined)
    throw new Error(
      `built environment "${environment.id}" has no connector "${connectorId}"`,
    );
  return connector;
}
