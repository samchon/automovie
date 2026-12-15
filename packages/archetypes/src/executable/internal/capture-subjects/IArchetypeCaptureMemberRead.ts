import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/** A capture member's current model, placement and optional solved goals. */
export interface IArchetypeCaptureMemberRead {
  archetype: AutoMovieArchetype;
  placement?: IAutoMovieTransform;
  /**
   * Authored/solved terminal axis goals from this same sample, model
   * metres; absent when the consumer exposes none.
   */
  goals?: ReadonlyMap<
    AutoMovieArchetypeQuadrupedBody.Bone,
    IAutoMovieVector3
  >;
}
