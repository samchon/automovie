import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { GolfClubRecipe } from "./GolfClubRecipe";

import { AutoMovieArchetypeGolfClub } from "../../sport/AutoMovieArchetypeGolfClub";

/** A golf club: a driver, an iron or a putter. */
export function createGolfClubArchetype(
  params: AutoMovieArchetypeGolfClub.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeGolfClub.Affordance,
  AutoMovieArchetypeGolfClub.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGolfClub.Dimension> =
  new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGolfClub.Dimension>(
    "golfClub",
    GolfClubRecipe.UNITS,
    seed,
    params,
  );
  const kind: AutoMovieArchetypeGolfClub.Kind = params.kind;
  const d: Record<AutoMovieArchetypeGolfClub.Dimension, number> =
  draw.dimensions(GolfClubRecipe.BANDS[kind]);
  const builder: AutoMovieArchetypeBuilder<
  AutoMovieArchetypeGolfClub.Affordance,
  AutoMovieArchetypeGolfClub.Dimension
> = new AutoMovieArchetypeBuilder({
  material: "composite",
  acoustic: "metal",
  id: params.id,
  name: kind,
  draw,
});
  const high: number = GolfClubRecipe.HEAD_HEIGHT[kind];
  builder.box(
    "head",
    AutoMovieEngineVector3.create(d.headWidth, high, d.headDepth),
    AutoMovieEngineVector3.create(d.headWidth / 2, high / 2, 0),
    { color: kind === "driver" ? "#2c2f33" : "#b8bcc2", density: 2 },
  );
  builder.rod(
  "shaft",
  GolfClubRecipe.SHAFT / 2,
  AutoMovieEngineVector3.create(0, high, 0),
  AutoMovieEngineVector3.create(0, d.length - GolfClubRecipe.GRIP_LENGTH, 0),
  { color: "#8a8d91" },
);
  builder.rod(
  "grip",
  d.gripDiameter / 2,
  AutoMovieEngineVector3.create(0, d.length - GolfClubRecipe.GRIP_LENGTH, 0),
  AutoMovieEngineVector3.create(0, d.length, 0),
  { color: "#1d1f22" },
);
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        d.length - GolfClubRecipe.GRIP_LENGTH / 2,
        0,
      ),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: d.gripDiameter,
    length: GolfClubRecipe.GRIP_LENGTH,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        d.headWidth / 2,
        high / 2,
        d.headDepth / 2,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: d.headWidth,
  });
  builder.affordance({
    id: "head",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(d.headWidth / 2, high / 2, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
