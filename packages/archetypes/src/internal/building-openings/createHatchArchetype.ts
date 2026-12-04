import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { HATCH } from "./AutoMovieArchetypeHatchData";

import { AutoMovieArchetypeHatch } from "../../architecture/AutoMovieArchetypeHatch";

/** Build a steel roof hatch with its curb at model Y zero. */
export function createHatchArchetype(
  params: AutoMovieArchetypeHatch.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHatch.Affordance,
  AutoMovieArchetypeHatch.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHatch.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHatch.Dimension>(
      "hatch",
      AutoMovieArchetypeHatch.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeHatch.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeHatch.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHatch.Affordance,
    AutoMovieArchetypeHatch.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: "roof hatch",
    draw,
  });
  const red: string = "#8c3b22";
  const outerX: number =
    HATCH.length +
    2 * HATCH.wall;
  for (const [id, z] of [
    [
      "curb-ladder",
      HATCH.width / 2 +
        HATCH.wall / 2,
    ],
    [
      "curb-hinge",
      -(
        HATCH.width / 2 +
        HATCH.wall / 2
      ),
    ],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(
        outerX,
        HATCH.curb,
        HATCH.wall,
      ),
      AutoMovieEngineVector3.create(
        0,
        HATCH.curb / 2,
        z,
      ),
      { color: red },
    );
  for (const [id, x] of [
    [
      "curb-left",
      HATCH.length / 2 +
        HATCH.wall / 2,
    ],
    [
      "curb-right",
      -(
        HATCH.length / 2 +
        HATCH.wall / 2
      ),
    ],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(
        HATCH.wall,
        HATCH.curb,
        HATCH.width,
      ),
      AutoMovieEngineVector3.create(
        x,
        HATCH.curb / 2,
        0,
      ),
      { color: red },
    );
  builder.box(
    "cover",
    AutoMovieEngineVector3.create(
      outerX,
      HATCH.cover,
      HATCH.width +
        2 * HATCH.wall,
    ),
    AutoMovieEngineVector3.create(
      0,
      HATCH.curb +
        HATCH.cover / 2,
      0,
    ),
    { color: red },
  );
  builder.affordance({
    id: "hinge",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        HATCH.curb,
        -(
          HATCH.width / 2 +
          HATCH.wall
        ),
      ),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: HATCH.swing,
    parts: ["cover"],
  });
  builder.affordance({
    id: "push",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        HATCH.curb,
        0,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: HATCH.length,
    depth: HATCH.width,
    rides: "hinge",
  });
  builder.affordance({
    id: "opening",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        HATCH.curb,
        HATCH.width / 2,
      ),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: HATCH.length,
    height: HATCH.width,
  });
  return builder.build(d.mass);
}
