import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/AutoMovieArchetypeStageWeaponProp";
import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * Record the midpoint and outward normal of the left boundary of the marked
 * edge cell: the blade's back, facing away from its edge, so a scene can tell
 * the cutting side from the spine.
 */
export function addRearStagePoleBladeProp(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  >,
  lower: StagePoleBladePropSection,
  upper: StagePoleBladePropSection,
  height: number,
): void {
  builder.affordance({
    id: "rear",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        ((lower[1] + upper[1]) / 2) * height,
        ((lower[0] + upper[0]) / 2) * height,
        0,
      ),
      AutoMovieEngineVector3.create(
        lower[0] - upper[0],
        upper[1] - lower[1],
        0,
      ),
      AutoMovieEngineVector3.create(
        upper[1] - lower[1],
        upper[0] - lower[0],
        0,
      ),
    ),
    extent: null,
  });
}
