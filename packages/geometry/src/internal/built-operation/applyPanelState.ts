import type {
  IAutoMovieBuiltElement,
  IAutoMovieMovablePanel,
  IAutoMovieOperationState,
  IAutoMoviePanelValue,
} from "@automovie/interface";

import { travelDelta } from "./travelDelta";

/*
 * Place every panel of one opening at the travel a state gives it.
 */
export function applyPanelState(
  elements: readonly IAutoMovieBuiltElement[],
  panels: readonly IAutoMovieMovablePanel[],
  state: IAutoMovieOperationState,
  deltas: (number[] | undefined)[],
): void {
  for (const panel of panels) {
    const entry: IAutoMoviePanelValue | undefined = state.panels.find(
      (candidate: IAutoMoviePanelValue): boolean => candidate.panel === panel.id,
    );
    if (entry === undefined) continue;
    const place: number = elements.findIndex(
      (element: IAutoMovieBuiltElement): boolean => element.id === panel.element,
    );
    if (place >= 0) deltas[place] = travelDelta(panel.motion, entry.value);
  }
}
