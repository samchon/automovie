import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeVesselData } from "./AutoMovieArchetypeVesselData";

import type { IVesselConstructionDishGripBuilder } from "./IVesselConstructionDishGripBuilder";
import type { VesselConstructionDishGripGrip } from "./VesselConstructionDishGripGrip";

/**
 * Define a grip from below the bottom floor of a shallow vessel.
 */
export function dishGripVesselConstruction(builder: IVesselConstructionDishGripBuilder, grip: VesselConstructionDishGripGrip): void {
  builder.affordance({
    id: "body",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeVesselData.WALL / 2,
        0,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip,
    aperture: AutoMovieArchetypeVesselData.WALL,
  });
}
