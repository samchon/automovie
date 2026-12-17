import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStageMaceProp } from "../../props/equipment/AutoMovieArchetypeStageMaceProp";
import { buildStageShaftConstruction } from "./buildStageShaftConstruction";

/** Padded round-headed stage prop. */
export function createStageMacePropArchetype(
  params: AutoMovieArchetypeStageMaceProp.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageMaceProp.Affordance,
  AutoMovieArchetypeStageMaceProp.Dimension
> {
  return buildStageShaftConstruction(
    "mace",
    params,
    seed,
    0.8,
    (builder, height) => {
      const radius: number = 0.115 * height;
      const centre: number = height - radius;
      builder.ball(
        "ornament",
        radius,
        AutoMovieCoreVector3.create(0, centre, 0),
        {
          color: "#53575b",
        },
      );
      builder.affordance({
        id: "point",
        kind: "surface",
        direction: "along",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieCoreVector3.create(0, height, 0),
        ),
        extent: null,
      });
      builder.affordance({
        id: "strike",
        kind: "surface",
        direction: "normal",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieCoreVector3.create(0, centre, radius),
          AutoMovieCoreVector3.create(0, 0, 1),
          AutoMovieCoreVector3.create(1, 0, 0),
        ),
        extent: null,
      });
    },
  );
}
