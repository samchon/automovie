import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IQuadrupedSupportKey } from "./IQuadrupedSupportKey";

/**
 * One sample's admitted root, shared by its displayed pose and rigid contacts.
 */
export interface IQuadrupedRidePoseGoalsPrepared<
  Id extends string,
  Dimension extends string,
> {
  /** Record free coordinates without emitting a display model. */
  key: () => IQuadrupedSupportKey;
  /**
   * Emit all four exact chains under one physically feasible body root.
   */
  sample: () => AutoMovieArchetype<Id, Dimension>;

  /**
   * One contact's model-space frame at the admitted root, without emitting the
   * model. A limb, shoulder blade or held line's contact requires `sample`.
   */
  frame: (id: string) => IAutoMovieTransform | undefined;

  /**
   * The hindquarters' model-space rigid motion from neutral at this root and
   * pelvic turn.
   */
  quarters: () => AutoMovieArchetypeFrame.IMotion;
}
