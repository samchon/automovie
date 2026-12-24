import type { IForest } from "./IForest";

/** An entry in which nothing was declared yet. */
export function emptyForest(stamp: number): IForest {
  return { stamp, revision: 0, roots: new Map(), collections: new Map(), bytes: 0, overlays: new Map(), used: 0 };
}
