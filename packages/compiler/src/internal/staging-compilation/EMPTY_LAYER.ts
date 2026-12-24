import type { IAddedLayer } from "./IAddedLayer";

/** A layer of additions for no seconds. Whoever is handed it lays a new one from their laws. */
export const EMPTY_LAYER: IAddedLayer = {
  statements: [],
  seconds: new Float64Array(0),
  below: [],
  follows: [],
  pieces: [],
  parts: [],
  tolerances: [],
  frames: [],
  findings: [],
};
