import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeFootballFlag } from "../../sport/AutoMovieArchetypeFootballFlag";

export function createFootballFlagArchetype(
  params: AutoMovieArchetypeFootballFlag.IParams = {},
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypeFootballFlag.Affordance, never> {
  const draw: AutoMovieArchetypeDrawSession<never> =
    new AutoMovieArchetypeDrawSession("footballFlag", {}, seed, {});
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeFootballFlag.Affordance,
    never
  > = new AutoMovieArchetypeBuilder({
    material: "fabric",
    id: params.id,
    name: "football flag",
    draw,
  });
  builder.box(
    "strip",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeFootballFlag.WIDTH,
      AutoMovieArchetypeFootballFlag.LENGTH,
      AutoMovieArchetypeFootballFlag.THICKNESS,
    ),
    AutoMovieEngineVector3.create(
      0,
      -AutoMovieArchetypeFootballFlag.LENGTH / 2,
      0,
    ),
    { color: "#e8452c" },
  );
  for (const [id, y] of [
    ["socket", 0],
    ["grip", -AutoMovieArchetypeFootballFlag.LENGTH / 2],
    ["tip", -AutoMovieArchetypeFootballFlag.LENGTH],
  ] as const)
    builder.affordance({
      id,
      kind: id === "grip" ? "handle" : "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, y, 0),
      ),
      extent: null,
    });

  // A flag's nominal mass, kilograms; provisional.
  return builder.build(0.02);
}
