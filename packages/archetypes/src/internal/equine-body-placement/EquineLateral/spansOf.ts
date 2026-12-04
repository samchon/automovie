import type { IWindow } from "./IWindow";
import type { ISpan } from "./ISpan";
import { prepareEntered } from "./prepareEntered";

/**
 * The spans of the figures, in their listed order.
 */
export function spansOf(windows: readonly IWindow[]): ISpan[] {
  return windows.map(
    (window: IWindow): ISpan => ({
      start: window.from,
      end: window.to,
      window,
      entered: prepareEntered(window),
    }),
  );
}
