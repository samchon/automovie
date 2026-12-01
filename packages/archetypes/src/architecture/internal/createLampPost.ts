import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLampPost } from "../AutoMovieArchetypeLampPost";
import { StreetFixtureDraw } from "./StreetFixtureDraw";

/*
 * A lamp post with a ground base, upright grip and post-top luminaire.
 *
 * The mounting height and base and luminaire dimensions locate the grip on the
 * shaft. The lowest point of the fixture stands on Y = 0.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createLampPost(
  params: AutoMovieArchetypeLampPost.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLampPost.Affordance,
  AutoMovieArchetypeLampPost.Dimension
> {
  const {
    builder,
    d,
  }: StreetFixtureDraw.IFixture<AutoMovieArchetypeLampPost.Affordance> =
    StreetFixtureDraw.begin(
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
  StreetFixtureDraw.shaft(builder, foot, height, diameter);
  return builder.build(d.mass!);
}
