import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Each link's guided articulation at a time, clamped to the keys. */
export type LeggedArticulationGuide = (
  t: number,
) => readonly IAutoMovieQuaternion[];
