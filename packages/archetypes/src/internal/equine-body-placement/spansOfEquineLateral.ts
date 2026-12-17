import type { IEquineLateralSpan } from "./IEquineLateralSpan";
import type { IEquineLateralWindow } from "./IEquineLateralWindow";
import { prepareEnteredEquineLateral } from "./prepareEnteredEquineLateral";

/**
 * The spans of the figures, in their listed order.
 */
export function spansOfEquineLateral(
  windows: readonly IEquineLateralWindow[],
): IEquineLateralSpan[] {
  return windows.map(
    (window: IEquineLateralWindow): IEquineLateralSpan => ({
      start: window.from,
      end: window.to,
      window,
      entered: prepareEnteredEquineLateral(window),
    }),
  );
}
