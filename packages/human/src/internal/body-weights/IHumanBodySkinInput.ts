import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/** Everything that decides the binding of the body's skin. */
export interface IHumanBodySkinInput extends Omit<
  IHumanBodyWeightBinding,
  "rows"
> {
  /** Four palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: number[];

  /** Four influences per vertex. Four zeros ask for a transferred row. */
  readonly weights: number[];

  /** The resolved bones of the rest skeleton. */
  readonly restBones: readonly IAutoMovieResolvedBone[];

  /** Whether the skeleton is registered, with one thoracic bone for the donor's two. */
  readonly registered: boolean;
}
