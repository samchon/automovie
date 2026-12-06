import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieCarriageValue,
  IAutoMovieConnectorCarriage,
  IAutoMovieConnectorState,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { builtSpaceStatesVolume } from "../built-space-volume/builtSpaceStatesVolume";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { position } from "../matrix/matrix4/position";
import type { IValidateBuiltCarriageServiceClaim } from "./IValidateBuiltCarriageServiceClaim";
import { environmentWorldMatrices } from "../built-operation/environmentWorldMatrices";
import { environmentContainsPoint } from "../built-space-volume/environmentContainsPoint";

export function validateBuiltCarriageService(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  function bounded(spaceId: string): boolean {
    const included: string[] = builtSpaceSubtree(
      environment.spaces,
      spaceId,
    );
    return environment.spaces.some(
      (space: IAutoMovieBuiltSpace): boolean =>
        included.includes(space.id) && builtSpaceStatesVolume(space),
    );
  }
  environment.connectors.forEach(
    (connector: IAutoMovieBuiltConnector, index: number): void => {
      const operation: IAutoMovieBuiltConnector["operation"] =
        connector.operation;
      if (operation === undefined) return;
      const carriages: Map<string, IAutoMovieConnectorCarriage> = new Map(
        operation.carriages.map(
          (
            carriage: IAutoMovieConnectorCarriage,
          ): [string, IAutoMovieConnectorCarriage] => [carriage.id, carriage],
        ),
      );
      operation.states.forEach(
        (state: IAutoMovieConnectorState, stateIndex: number): void => {
          const claims: IValidateBuiltCarriageServiceClaim[] = [];
          state.carriages.forEach(
            (entry: IAutoMovieCarriageValue, valueIndex: number): void => {
              if (entry.serves !== null && bounded(entry.serves))
                claims.push({
                  space: entry.serves,
                  carriage: entry.carriage,
                  at: valueIndex,
                });
            },
          );
          if (claims.length === 0) return;
          const matrices: number[][] = environmentWorldMatrices(
            environment,
            (
              member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector,
            ): string =>
              member === connector ? state.id : member.operation!.state,
          );
          for (const claim of claims) {
            const carriage: IAutoMovieConnectorCarriage = carriages.get(
              claim.carriage,
            )!;
            const point: IAutoMovieVector3 = position(
              matrices[
                environment.elements.findIndex(
                  (element: IAutoMovieBuiltElement): boolean =>
                    element.id === carriage.element,
                )
              ]!,
            );
            if (
              environmentContainsPoint(environment, claim.space, point) ===
              false
            )
              collector.push(
                "range",
                `${root}.connectors[${index}].operation.states[${stateIndex}].carriages[${claim.at}].serves`,
                `operating state "${state.id}" stands carriage "${carriage.id}" at (${point.x}, ${point.y}, ${point.z}), which is outside the space "${claim.space}" it serves`,
                claim.space,
              );
          }
        },
      );
    },
  );
}
