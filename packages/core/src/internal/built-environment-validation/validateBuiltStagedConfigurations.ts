import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieConnectorCarriage,
  IAutoMovieConnectorState,
  IAutoMovieMovablePanel,
  IAutoMovieOperationState,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { environmentWorldMatrices } from "../built-operation/environmentWorldMatrices";
import { elementSubtree } from "../built-topology/elementSubtree";
import { SHEAR_ADVICE } from "./SHEAR_ADVICE";
import { appendCombinedStateDefects } from "./appendCombinedStateDefects";
import { cannotRepresentWorldTrs } from "./cannotRepresentWorldTrs";

export function validateBuiltStagedConfigurations(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const base: number[][] =
    environmentWorldMatrices(environment);
  environment.elements.forEach(
    (element: IAutoMovieBuiltElement, index: number): void => {
      if (cannotRepresentWorldTrs(base[index]!))
        collector.push(
          "type",
          `${root}.elements[${index}].transform`,
          `the composed hierarchy contains shear or coordinates that overflow binary64, ${SHEAR_ADVICE}`,
          element.transform,
        );
    },
  );
  /*
   * Report the first element one alternative state shears, if any.
   */
  function alternative(
    member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector,
    state: string,
    moved: readonly string[],
    path: string,
  ): void {
    const matrices: number[][] = environmentWorldMatrices(
      environment,
      (other: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector): string =>
        other === member ? state : other.operation!.state,
    );
    for (const id of elementSubtree(environment.elements, moved))
      if (
        cannotRepresentWorldTrs(
          matrices[
            environment.elements.findIndex(
              (element: IAutoMovieBuiltElement): boolean => element.id === id,
            )
          ]!,
        )
      ) {
        collector.push(
          "type",
          path,
          `operating state "${state}" composes shear into element "${id}", ${SHEAR_ADVICE}`,
          state,
        );
        return;
      }
  }
  environment.openings.forEach(
    (opening: IAutoMovieBuiltOpening, index: number): void => {
      const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
      if (operation === undefined) return;
      operation.states.forEach(
        (state: IAutoMovieOperationState, stateIndex: number): void => {
          if (state.id !== operation.state)
            alternative(
              opening,
              state.id,
              operation.panels.map(
                (panel: IAutoMovieMovablePanel): string => panel.element,
              ),
              `${root}.openings[${index}].operation.states[${stateIndex}]`,
            );
        },
      );
    },
  );
  environment.connectors.forEach(
    (connector: IAutoMovieBuiltConnector, index: number): void => {
      const operation: IAutoMovieBuiltConnector["operation"] =
        connector.operation;
      if (operation === undefined) return;
      operation.states.forEach(
        (state: IAutoMovieConnectorState, stateIndex: number): void => {
          if (state.id !== operation.state)
            alternative(
              connector,
              state.id,
              operation.carriages.map(
                (carriage: IAutoMovieConnectorCarriage): string =>
                  carriage.element,
              ),
              `${root}.connectors[${index}].operation.states[${stateIndex}]`,
            );
        },
      );
    },
  );
  appendCombinedStateDefects(environment, root, collector);
}
