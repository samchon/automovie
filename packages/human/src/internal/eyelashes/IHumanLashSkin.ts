import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/**
 * Immutable seated rest generation carrying the eyelid ports. The frontal
 * axis is +X, up is +Y and wearer right is +Z, in metres.
 */
export type IHumanLashSkin = Pick<
  IAutoMovieHumanPreparedSkin,
  "bodyMesh" | "coordinates" | "owners" | "restBones" | "revision" | "stationSpans"
>;
