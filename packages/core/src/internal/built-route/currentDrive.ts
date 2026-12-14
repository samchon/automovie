import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorState,
} from "@automovie/interface";

/**
 * The drive of the state the connector's operation currently stands in, or
 * null for a run with no operation.
 */
export function currentDrive(
  connector: IAutoMovieBuiltConnector,
): IAutoMovieConnectorState["drive"] | null {
  const operation: IAutoMovieBuiltConnector["operation"] = connector.operation;
  if (operation === undefined) return null;
  return (
    operation.states.find(
      (state: IAutoMovieConnectorState): boolean =>
        state.id === operation.state,
    )?.drive ?? null
  );
}
