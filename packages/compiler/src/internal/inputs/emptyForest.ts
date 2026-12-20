import type { IForest } from "./IForest";

export function emptyForest(): IForest {
  return { roots: new Map(), collections: new Map(), revision: 0, modified: [0, 0, 0], bytes: 0 };
}
