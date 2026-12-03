import type { IAutoMovieLoftViewSourceFullnessShoulder } from "./IAutoMovieLoftViewSourceFullnessShoulder";
import type { IAutoMovieLoftViewSourceFullnessTop } from "./IAutoMovieLoftViewSourceFullnessTop";

/**
 * Prepared fullness of a direct native view source. Shoulder uses one shared
 * share and optional cyclic departures. Top uses four quarter shares and
 * optional guide touch plus either one split per quarter or ordered split
 * lists. Touch and split coordinates share extent closure, while angle and
 * share use their own scalar maps. Keep the outlines unchanged during station
 * reads.
 */
export type IAutoMovieLoftViewSourceFullness =
  | IAutoMovieLoftViewSourceFullnessShoulder
  | IAutoMovieLoftViewSourceFullnessTop;
