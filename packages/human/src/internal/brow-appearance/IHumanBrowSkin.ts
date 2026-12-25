import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/** Immutable seated rest generation. The frontal axis is +X and wearer right is +Z. */
export type IHumanBrowSkin = Pick<
  IAutoMovieHumanPreparedSkin,
  "bodyMesh" | "coordinates" | "owners" | "restBones" | "revision"
> & {
  /** Optional anatomical sex override; omitted, inferred continuously from craniofacial proportions. */
  readonly sex?: "female" | "male";
};
