import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeFootballFlag } from "../../sport/AutoMovieArchetypeFootballFlag";
import { FOOTBALL_FLAG_LENGTH } from "./FOOTBALL_FLAG_LENGTH";
import { FOOTBALL_FLAG_THICKNESS } from "./FOOTBALL_FLAG_THICKNESS";
import { FOOTBALL_FLAG_WIDTH } from "./FOOTBALL_FLAG_WIDTH";

/**
 * One flag of a flag football belt at the IFAF Flag Football Rules' dimensions:
 * a strip 15 to 16 inches long from its socket (the middle, 15.5 in), 1.8 to
 * 2.0 inches wide (1.9 in) and 0.02 to 0.10 inches thick (0.06 in), hanging
 * down along -Y from its socket at the origin.
 */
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
      FOOTBALL_FLAG_WIDTH,
      FOOTBALL_FLAG_LENGTH,
      FOOTBALL_FLAG_THICKNESS,
    ),
    AutoMovieEngineVector3.create(
      0,
      -FOOTBALL_FLAG_LENGTH / 2,
      0,
    ),
    { color: "#e8452c" },
  );
  for (const [id, y] of [
    ["socket", 0],
    ["grip", -FOOTBALL_FLAG_LENGTH / 2],
    ["tip", -FOOTBALL_FLAG_LENGTH],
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
