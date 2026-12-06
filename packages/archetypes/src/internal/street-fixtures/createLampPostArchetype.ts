import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IStreetFixtureDrawFixture } from "./IStreetFixtureDrawFixture";
import { beginStreetFixtureDraw } from "./beginStreetFixtureDraw";
import { shaftStreetFixtureDraw } from "./shaftStreetFixtureDraw";

import type { AutoMovieArchetypeLampPost } from "../../architecture/AutoMovieArchetypeLampPost";

/** A lamp post with a ground base, upright grip and post-top luminaire. */
export function createLampPostArchetype(
  params: AutoMovieArchetypeLampPost.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLampPost.Affordance,
  AutoMovieArchetypeLampPost.Dimension
> {
  const {
    builder,
    d,
  }: IStreetFixtureDrawFixture<AutoMovieArchetypeLampPost.Affordance> =
    beginStreetFixtureDraw(
      "lampPost",
      "lamp post",
      "composite",
      params,
      seed,
      "metal",
    );
  const height: number = d.height!;
  const diameter: number = d.diameter!;
  const foot: number = d.baseHeight!;
  const color: string = "#2f3236";
  builder.rod(
    "base",
    d.base! / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, foot, 0),
    { color },
  );
  builder.rod(
    "shaft",
    diameter / 2,
    AutoMovieEngineVector3.create(0, foot, 0),
    AutoMovieEngineVector3.create(0, height, 0),
    { color },
  );
  builder.rod(
    "luminaire",
    d.head! / 2,
    AutoMovieEngineVector3.create(0, height, 0),
    AutoMovieEngineVector3.create(0, height + d.headHeight!, 0),
    { color: "#f4f1e0" },
  );
  shaftStreetFixtureDraw(builder, foot, height, diameter);
  return builder.build(d.mass!);
}
