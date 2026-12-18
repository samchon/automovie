import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";

/** One model as a capture draws it. */
export interface IArchetypeCaptureMember {
  /**
   * The object's name in the scene, the first segment of its parts' and
   * marks' paths.
   */
  name: string;

  /** The model at its drawn pose. */
  archetype: AutoMovieArchetype;

  /** Where its root stands; on the floor grid when absent. */
  placement?: IAutoMovieTransform | undefined;
}
