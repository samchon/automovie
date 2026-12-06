import type { IWindow } from "./IWindow";

/**
 * Prepare whether a second is the window's, whose end is the action's own last
 * instant where it lasts as long.
 */
export function prepareHeld(at: IWindow, end: number): (t: number) => boolean {
  const start: number = at.reach;
  const stop: number = at.back < end ? at.back : Infinity;
  return (t: number): boolean => start <= t && t < stop;
}
