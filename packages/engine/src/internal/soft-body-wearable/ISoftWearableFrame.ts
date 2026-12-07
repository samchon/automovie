import type { IAutoMovieSoftNodeTransform } from "@automovie/interface";

import type { ISoftWearableActor } from "./ISoftWearableActor";

/** One frame's named nodes and actors, by their place in the subject lists. */
export interface ISoftWearableFrame {
  nodes: readonly (IAutoMovieSoftNodeTransform | undefined)[];
  actors: readonly (ISoftWearableActor | undefined)[];
}
