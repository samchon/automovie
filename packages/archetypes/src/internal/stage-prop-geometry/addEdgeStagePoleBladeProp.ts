import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/AutoMovieArchetypeStageWeaponProp";
import type { StagePoleBladePropBladeEdge } from "./StagePoleBladePropBladeEdge";
import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * Record the midpoint and outward normal of the right edge of a silhouette
 * cell.
 */
export function addEdgeStagePoleBladeProp(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  >,
  id: StagePoleBladePropBladeEdge,
  lower: StagePoleBladePropSection,
  upper: StagePoleBladePropSection,
  height: number,
): void {
  builder.affordance({
    id,
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        ((lower[2] + upper[2]) / 2) * height,
        ((lower[0] + upper[0]) / 2) * height,
        0,
      ),
      AutoMovieEngineVector3.create(
        upper[0] - lower[0],
        lower[2] - upper[2],
        0,
      ),
      AutoMovieEngineVector3.create(
        upper[2] - lower[2],
        upper[0] - lower[0],
        0,
      ),
    ),
    extent: null,
  });
}
