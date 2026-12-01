import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBollard } from "../AutoMovieArchetypeBollard";
import { StreetFixtureDraw } from "./StreetFixtureDraw";

/*
 * A ground-standing steel bollard with a shaft grip and a top surface.
 *
 * The installed height and selected Reliance pipe diameter supply the shaft,
 * its bar and its top support. The lowest point of the fixture stands on Y =
 * 0.
 * Parameter params: The scene identifier, model choice and supported dimension
 * overrides.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createBollard(
  params: AutoMovieArchetypeBollard.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBollard.Affordance,
  AutoMovieArchetypeBollard.Dimension
> {
  const {
    builder,
    d,
  }: StreetFixtureDraw.IFixture<AutoMovieArchetypeBollard.Affordance> =
    StreetFixtureDraw.begin("bollard", "bollard", "steel", params, seed);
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
  StreetFixtureDraw.shaft(builder, 0, height, diameter);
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
