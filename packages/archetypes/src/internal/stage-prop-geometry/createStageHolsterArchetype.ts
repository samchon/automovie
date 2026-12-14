import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStageHolster } from "../../weapons/AutoMovieArchetypeStageHolster";
import { buildStageCarrierConstruction } from "./buildStageCarrierConstruction";
import { facingWearerStageCarrierConstruction } from "./facingWearerStageCarrierConstruction";

/** Worn belt holster silhouette. */
export function createStageHolsterArchetype(
  params: AutoMovieArchetypeStageHolster.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageHolster.Affordance,
  AutoMovieArchetypeStageHolster.Dimension
> {
  return buildStageCarrierConstruction(
    "holster",
    params,
    seed,
    (builder, d) => {
      builder.box(
        "loop",
        AutoMovieCoreVector3.create(0.01, 0.06, 0.06),
        AutoMovieCoreVector3.create(0, 0, 0),
        {
          color: "#2c2f33",
        },
      );
      builder.box(
        "pouch",
        AutoMovieCoreVector3.create(0.04, d.depth!, 0.07),
        AutoMovieCoreVector3.create(0.025, d.ride! - d.depth! / 2, 0),
        { color: "#2c2f33" },
      );
      builder.affordance({
        id: "socket",
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieCoreVector3.create(0.025, d.ride!, 0),
        ),
        extent: null,
      });
      builder.affordance({
        id: "belt",
        kind: "hook",
        frame: facingWearerStageCarrierConstruction(
          AutoMovieCoreVector3.create(0, 0, 0),
        ),
        extent: null,
      });
    },
  );
}
