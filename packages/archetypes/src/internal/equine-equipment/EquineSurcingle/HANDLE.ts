import type { IHandle } from "./IHandle";

/**
 * The handles' grip above the pad's top, metres, and the length of the
 * gripped bar: estimates inside the 280 mm between a handle's fixing points.
 */
export const HANDLE: Readonly<IHandle> = {
  rise: 0.12,
  length: 0.12,
};
