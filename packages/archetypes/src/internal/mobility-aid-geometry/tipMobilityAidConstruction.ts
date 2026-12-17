import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IMobilityAidConstructionTipBuilder } from "./IMobilityAidConstructionTipBuilder";

/**
 * Put the downward floor reference under the model origin.
 */
export function tipMobilityAidConstruction(
  builder: IMobilityAidConstructionTipBuilder,
): void {
  builder.affordance({
    id: "tip",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, 0, 0),
      AutoMovieCoreVector3.create(0, -1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
