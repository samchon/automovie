import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeEasel } from "../../props/equipment/AutoMovieArchetypeEasel";
import { EASEL_SIZE } from "./EASEL_SIZE";

/** An easel standing on the floor with a canvas upright on it. */
export function createEaselArchetype(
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
  draw.derive("width", EASEL_SIZE.width);
  draw.derive("height", EASEL_SIZE.height);
  draw.derive("centre", EASEL_SIZE.centre);
  draw.derive("mass", EASEL_SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEasel.Affordance,
    AutoMovieArchetypeEasel.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "easel",
    name: "easel",
    material: "wood",
    draw,
  });
  const tall: number = EASEL_SIZE.centre + EASEL_SIZE.height / 2 + 0.2;
  for (const side of [-1, 1])
    builder.box(
      `leg${side}`,
      AutoMovieCoreVector3.create(0.03, tall, 0.03),
      AutoMovieCoreVector3.create((side * EASEL_SIZE.width) / 2, tall / 2, 0.05),
      {
        color: "#7a5a3a",
      },
    );
  builder.box(
    "ledge",
    AutoMovieCoreVector3.create(EASEL_SIZE.width + 0.06, 0.03, 0.06),
    AutoMovieCoreVector3.create(
      0,
      EASEL_SIZE.centre - EASEL_SIZE.height / 2 - 0.015,
      0,
    ),
    { color: "#7a5a3a" },
  );
  builder.box(
    "canvas",
    AutoMovieCoreVector3.create(EASEL_SIZE.width, EASEL_SIZE.height, 0.02),
    AutoMovieCoreVector3.create(0, EASEL_SIZE.centre, 0),
    {
      color: "#f3efe6",
    },
  );
  builder.affordance({
    id: "canvas",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, EASEL_SIZE.centre, -0.01),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    width: EASEL_SIZE.width,
    depth: EASEL_SIZE.height,
  });
  return builder.build(EASEL_SIZE.mass);
}
