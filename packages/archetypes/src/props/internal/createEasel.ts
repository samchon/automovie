import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEasel } from "../AutoMovieArchetypeEasel";

/*
 * An easel standing on the floor with a canvas upright on it.
 *
 * The easel stands at the origin, the canvas' painted face toward `-Z`, where
 * the painter stands. `canvas` is that face, its outward normal (`+Y` of the
 * frame) toward `-Z` and its `X` along world `+X`, `width` across and `depth`
 * up, centred at `centre` above the floor.
 * Parameter params: The optional scene id.
 * Returns: The easel and its canvas surface, metres.
 */
export function createEasel(
  params: AutoMovieArchetypeEasel.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeEasel.Affordance,
  AutoMovieArchetypeEasel.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEasel.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "easel",
      { width: "m", height: "m", centre: "m", mass: "kg" },
      undefined,
    );
  draw.derive("width", SIZE.width);
  draw.derive("height", SIZE.height);
  draw.derive("centre", SIZE.centre);
  draw.derive("mass", SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEasel.Affordance,
    AutoMovieArchetypeEasel.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "easel",
    name: "easel",
    material: "wood",
    draw,
  });
  const tall: number = SIZE.centre + SIZE.height / 2 + 0.2;
  for (const side of [-1, 1])
    builder.box(
      `leg${side}`,
      AutoMovieEngineVector3.create(0.03, tall, 0.03),
      AutoMovieEngineVector3.create((side * SIZE.width) / 2, tall / 2, 0.05),
      {
        color: "#7a5a3a",
      },
    );
  builder.box(
    "ledge",
    AutoMovieEngineVector3.create(SIZE.width + 0.06, 0.03, 0.06),
    AutoMovieEngineVector3.create(0, SIZE.centre - SIZE.height / 2 - 0.015, 0),
    { color: "#7a5a3a" },
  );
  builder.box(
    "canvas",
    AutoMovieEngineVector3.create(SIZE.width, SIZE.height, 0.02),
    AutoMovieEngineVector3.create(0, SIZE.centre, 0),
    {
      color: "#f3efe6",
    },
  );
  builder.affordance({
    id: "canvas",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, SIZE.centre, -0.01),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: SIZE.width,
    depth: SIZE.height,
  });
  return builder.build(SIZE.mass);
}

/*
 * A studio easel holding a canvas. No source is read: the canvas' size, its
 * centre's height for a standing painter and the mass are provisional
 * construction estimates.
 */
const SIZE: Readonly<AutoMovieArchetypeEasel.ISize> = {
  width: 0.5,
  height: 0.6,
  centre: 1.35,
  mass: 6,
};
