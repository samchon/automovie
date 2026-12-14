import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningPanelPlacement,
  IAutoMovieOperationState,
} from "@automovie/interface";

import type {
  IBuiltWorldPlacement,
} from "../built-connector/IBuiltWorldPlacement";
import { requireOpening } from "../built-topology/requireOpening";
import { decompose } from "../matrix/matrix4/decompose";
import { normalize } from "../rotation/quaternion/normalize";
import { environmentWorldMatrices } from "./environmentWorldMatrices";

export function openingPanelPlacements(
  environment: IAutoMovieBuiltEnvironment,
  openingId: string,
  stateId?: string,
): IAutoMovieOpeningPanelPlacement[] {
  const opening: IAutoMovieBuiltOpening = requireOpening(
    environment,
    openingId,
  );
  const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
  if (operation === undefined) return [];
  if (
    stateId !== undefined &&
    !operation.states.some(
      (state: IAutoMovieOperationState): boolean => state.id === stateId,
    )
  )
    throw new Error(
      `opening "${openingId}" of built environment "${environment.id}" has no operating state "${stateId}"`,
    );
  const matrices: number[][] = environmentWorldMatrices(environment, stateId);
  return operation.panels.map(
    (panel: IAutoMovieMovablePanel): IAutoMovieOpeningPanelPlacement => {
      const matrix: number[] | undefined =
        matrices[
          environment.elements.findIndex(
            (element: IAutoMovieBuiltElement): boolean =>
              element.id === panel.element,
          )
        ];
      if (matrix === undefined)
        throw new Error(
          `built environment "${environment.id}" has no element "${panel.element}" for panel "${panel.id}"`,
        );
      const world: IBuiltWorldPlacement =
        decompose(matrix);
      return {
        panel: panel.id,
        element: panel.element,
        node: `${environment.id}/${panel.element}`,
        position: world.position,
        rotation: normalize(world.rotation),
        scale: world.scale,
      };
    },
  );
}
