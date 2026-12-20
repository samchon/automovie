import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieConnectorState,
  IAutoMovieOperationState,
} from "@automovie/interface";

import { applyCarriageState } from "./applyCarriageState";
import { applyPanelState } from "./applyPanelState";

/*
 * The element-local displacement every moving member carries in one state.
 */
export function operationDeltas(
  environment: IAutoMovieBuiltEnvironment,
  stateId: IAutoMovieBuiltEnvironment.StateSelection | undefined,
): (number[] | undefined)[] {
  function choose(
    member: IAutoMovieBuiltEnvironment.IOperatingMember,
    current: string,
  ): string | null {
    return typeof stateId === "function"
      ? stateId(member)
      : (stateId ?? current);
  }
  const deltas: (number[] | undefined)[] = [];
  for (const opening of environment.openings) {
    const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
    if (operation === undefined) continue;
    const wanted: string | null = choose(opening, operation.state);
    const state: IAutoMovieOperationState | undefined = operation.states.find(
      (candidate: IAutoMovieOperationState): boolean => candidate.id === wanted,
    );
    if (state !== undefined)
      applyPanelState(environment.elements, operation.panels, state, deltas);
  }
  for (const connector of environment.connectors) {
    const operation: IAutoMovieBuiltConnector["operation"] =
      connector.operation;
    if (operation === undefined) continue;
    const wanted: string | null = choose(connector, operation.state);
    const state: IAutoMovieConnectorState | undefined = operation.states.find(
      (candidate: IAutoMovieConnectorState): boolean => candidate.id === wanted,
    );
    if (state !== undefined)
      applyCarriageState(
        environment.elements,
        operation.carriages,
        state,
        deltas,
      );
  }
  return deltas;
}
