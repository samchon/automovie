import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { IStreetFixtureDrawFixture } from "./IStreetFixtureDrawFixture";
import { beginStreetFixtureDraw } from "./beginStreetFixtureDraw";
import { shaftStreetFixtureDraw } from "./shaftStreetFixtureDraw";

import type { AutoMovieArchetypeBollard } from "../../architecture/AutoMovieArchetypeBollard";

/** A ground-standing steel bollard with a shaft grip and a top surface. */
export function createBollardArchetype(
  params: AutoMovieArchetypeBollard.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBollard.Affordance,
  AutoMovieArchetypeBollard.Dimension
> {
  const {
    builder,
    d,
  }: IStreetFixtureDrawFixture<AutoMovieArchetypeBollard.Affordance> =
    beginStreetFixtureDraw("bollard", "bollard", "steel", params, seed);
  const height: number = d.height!;
  const diameter: number = d.diameter!;
  builder.rod(
    "shaft",
    diameter / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, height, 0),
    {
      color: "#e2b714",
      surface: "steel",
    },
  );
  shaftStreetFixtureDraw(builder, 0, height, diameter);
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
    width: diameter,
    depth: diameter,
  });
  return builder.build(d.mass!, { rests: "steel" });
}
