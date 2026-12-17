import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/** A capture member's current model and placement. */
export interface IArchetypeCaptureMemberRead {
  archetype: AutoMovieArchetype;
  placement?: IAutoMovieTransform;
}
