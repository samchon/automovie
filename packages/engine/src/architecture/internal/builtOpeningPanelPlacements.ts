import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieMovablePanel,
  type IAutoMovieOpeningPanelPlacement,
  IAutoMovieOperationState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { builtEnvironmentWorldMatrices } from "./builtEnvironmentWorldMatrices";
import { requireBuiltOpening } from "./requireBuiltOpening";

/*
 * Where an opening's panels stand, in world space, at one named state.
 *
 * Omitting the state answers for the state the record itself stands in, which
 * is the placement lowerBuiltEnvironment stages. Naming another one
 * answers for that state without editing the record, so a shot can ask where
 * the leaf would be when open without a second building.
 *
 * A state is a configuration rather than a moment. A door that swings on screen
 * is a shot `objectMotions` clip over the
 * IAutoMovieOpeningPanelPlacement.node ids this answers with, so the
 * architecture record never grows a second clock beside the shot's own.
 *
 * Entries follow the opening's panel order, each with the decomposed world
 * transform of the element the panel drives and a normalized rotation. Naming a
 * state applies it to every opening and run that declares a state with that id,
 * through builtEnvironmentWorldMatrices, so an ancestor leaf of another
 * opening moves too. An opening without an operation answers an empty list.
 * Throws an `Error` when the opening does not exist, the named state is not one
 * of its states, or a panel's element is missing from the record.
 * Parameter environment: Building record holding the opening.
 * Parameter openingId: Id of the opening whose panels are placed.
 * Parameter stateId: Operating state to answer for; the record's own when omitted.
 * Returns: One placement per panel, in panel order.
 */
export function builtOpeningPanelPlacements(
  environment: IAutoMovieBuiltEnvironment,
  openingId: string,
  stateId?: string,
): IAutoMovieOpeningPanelPlacement[] {
  const opening: IAutoMovieBuiltOpening = requireBuiltOpening(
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
  const matrices: Map<string, number[]> = builtEnvironmentWorldMatrices(
    environment,
    stateId,
  );
  return operation.panels.map(
    (panel: IAutoMovieMovablePanel): IAutoMovieOpeningPanelPlacement => {
      const matrix: number[] | undefined = matrices.get(panel.element);
      if (matrix === undefined)
        throw new Error(
          `built environment "${environment.id}" has no element "${panel.element}" for panel "${panel.id}"`,
        );
      const world: IBuiltOpeningPanelPlacementsWorld =
        AutoMovieEngineMatrix4.decompose(matrix);
      return {
        panel: panel.id,
        element: panel.element,
        node: `${environment.id}/${panel.element}`,
        position: world.position,
        rotation: AutoMovieEngineQuaternion.normalize(world.rotation),
        scale: world.scale,
      };
    },
  );
}

interface IBuiltOpeningPanelPlacementsWorld {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}
