import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieCarriageValue,
  IAutoMovieConnectorCarriage,
  IAutoMovieConnectorCarriagePlacement,
  IAutoMovieConnectorState,
} from "@automovie/interface";

import {
  environmentWorldMatrices,
} from "../built-operation/environmentWorldMatrices";
import { decompose } from "../matrix/matrix4/decompose";
import { normalize } from "../rotation/quaternion/normalize";
import type { IBuiltWorldPlacement } from "./IBuiltWorldPlacement";
import { requireConnector } from "./requireConnector";

export function connectorCarriagePlacements(
  environment: IAutoMovieBuiltEnvironment,
  connectorId: string,
  stateId?: string,
): IAutoMovieConnectorCarriagePlacement[] {
  const connector: IAutoMovieBuiltConnector = requireConnector(
    environment,
    connectorId,
  );
  const operation: IAutoMovieBuiltConnector["operation"] = connector.operation;
  if (operation === undefined) return [];
  const wanted: string = stateId ?? operation.state;
  const state: IAutoMovieConnectorState | undefined = operation.states.find(
    (candidate: IAutoMovieConnectorState): boolean => candidate.id === wanted,
  );
  if (stateId !== undefined && state === undefined)
    throw new Error(
      `connector "${connectorId}" of built environment "${environment.id}" has no operating state "${stateId}"`,
    );
  const matrices: number[][] = environmentWorldMatrices(environment, stateId);
  return operation.carriages.map(
    (
      carriage: IAutoMovieConnectorCarriage,
    ): IAutoMovieConnectorCarriagePlacement => {
      const matrix: number[] | undefined =
        matrices[
          environment.elements.findIndex(
            (element: IAutoMovieBuiltElement): boolean =>
              element.id === carriage.element,
          )
        ];
      if (matrix === undefined)
        throw new Error(
          `built environment "${environment.id}" has no element "${carriage.element}" for carriage "${carriage.id}"`,
        );
      const world: IBuiltWorldPlacement =
        decompose(matrix);
      return {
        carriage: carriage.id,
        element: carriage.element,
        node: `${environment.id}/${carriage.element}`,
        position: world.position,
        rotation: normalize(world.rotation),
        scale: world.scale,
        serves:
          (state?.carriages ?? []).find(
            (entry: IAutoMovieCarriageValue): boolean =>
              entry.carriage === carriage.id,
          )?.serves ?? null,
      };
    },
  );
}
