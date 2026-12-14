import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieMovablePanel,
} from "@automovie/interface";

import { compose } from "../matrix/matrix4/compose";
import { multiply } from "../matrix/matrix4/multiply";

/*
 * The world frame a panel's leaf stands in with its own travel at rest.
 *
 * The panel's own displacement is the last factor of its local matrix and moves
 * nothing above it, so its parent's staged matrix times its rest transform is
 * exactly the staging with that one joint removed.
 */
export function restingFrame(
  environment: IAutoMovieBuiltEnvironment,
  staged: readonly number[][],
  panel: IAutoMovieMovablePanel,
): number[] {
  const element: IAutoMovieBuiltElement | undefined =
    environment.elements.find(
      (candidate: IAutoMovieBuiltElement): boolean =>
        candidate.id === panel.element,
    );
  if (element === undefined)
    throw new Error(
      `built environment "${environment.id}" has no element "${panel.element}" for panel "${panel.id}"`,
    );
  const rest: number[] = compose(
    element.transform.translation,
    element.transform.rotation,
    element.transform.scale,
  );
  return element.parent === null
    ? rest
    : multiply(
        staged[
          environment.elements.findIndex(
            (candidate: IAutoMovieBuiltElement): boolean =>
              candidate.id === element.parent,
          )
        ]!,
        rest,
      );
}
