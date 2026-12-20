import type {
  IAutoMovieBuiltElement,
  IAutoMovieCarriageValue,
  IAutoMovieConnectorCarriage,
  IAutoMovieConnectorState,
} from "@automovie/interface";

import { travelDelta } from "./travelDelta";

/*
 * Place every carriage of one run at the travel a state gives it.
 */
export function applyCarriageState(
  elements: readonly IAutoMovieBuiltElement[],
  carriages: readonly IAutoMovieConnectorCarriage[],
  state: IAutoMovieConnectorState,
  deltas: (number[] | undefined)[],
): void {
  for (const carriage of carriages) {
    const entry: IAutoMovieCarriageValue | undefined = state.carriages.find(
      (candidate: IAutoMovieCarriageValue): boolean =>
        candidate.carriage === carriage.id,
    );
    if (entry === undefined) continue;
    const place: number = elements.findIndex(
      (element: IAutoMovieBuiltElement): boolean =>
        element.id === carriage.element,
    );
    if (place >= 0) deltas[place] = travelDelta(carriage.motion, entry.value);
  }
}
