import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeTableTennisTable } from "../../sport/AutoMovieArchetypeTableTennisTable";
import { TABLE_TENNIS_TABLE_HEIGHT } from "./TABLE_TENNIS_TABLE_HEIGHT";
import { TABLE_TENNIS_TABLE_LENGTH } from "./TABLE_TENNIS_TABLE_LENGTH";
import { TABLE_TENNIS_TABLE_NET } from "./TABLE_TENNIS_TABLE_NET";
import { TABLE_TENNIS_TABLE_WIDTH } from "./TABLE_TENNIS_TABLE_WIDTH";

/**
 * A table tennis table at the ITTF Laws' dimensions: the playing surface 2.74 m
 * long along Z and 1.525 m wide along X, lying 76 cm above the floor (Law
 * 2.1.1), with a net 15.25 cm high across its middle whose posts stand 15.25 cm
 * outside the side lines (Law 2.2.2), on four legs.
 */
export function createTableTennisTableArchetype(
  params: AutoMovieArchetypeTableTennisTable.IParams = {},
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypeTableTennisTable.Affordance, never> {
  const draw: AutoMovieArchetypeDrawSession<never> =
    new AutoMovieArchetypeDrawSession("tableTennisTable", {}, seed, {});
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTableTennisTable.Affordance,
    never
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "table tennis table",
    draw,
  });
  const top: number = 0.025;
  const leg: number = 0.05;
  builder.box(
    "top",
    AutoMovieEngineVector3.create(
      TABLE_TENNIS_TABLE_WIDTH,
      top,
      TABLE_TENNIS_TABLE_LENGTH,
    ),
    AutoMovieEngineVector3.create(
      0,
      TABLE_TENNIS_TABLE_HEIGHT - top / 2,
      0,
    ),
    { color: "#1d4f8f" },
  );
  builder.box(
    "net",
    AutoMovieEngineVector3.create(
      TABLE_TENNIS_TABLE_WIDTH +
        2 * TABLE_TENNIS_TABLE_NET,
      TABLE_TENNIS_TABLE_NET,
      0.004,
    ),
    AutoMovieEngineVector3.create(
      0,
      TABLE_TENNIS_TABLE_HEIGHT +
        TABLE_TENNIS_TABLE_NET / 2,
      0,
    ),
    { color: "#f2f2f2" },
  );
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      builder.box(
        `leg-${x < 0 ? "left" : "right"}-${z < 0 ? "near" : "far"}`,
        AutoMovieEngineVector3.create(
          leg,
          TABLE_TENNIS_TABLE_HEIGHT - top,
          leg,
        ),
        AutoMovieEngineVector3.create(
          x * (TABLE_TENNIS_TABLE_WIDTH / 2 - 2 * leg),
          (TABLE_TENNIS_TABLE_HEIGHT - top) / 2,
          z * (TABLE_TENNIS_TABLE_LENGTH / 2 - 2 * leg),
        ),
        { color: "#2b2b2b" },
      );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        TABLE_TENNIS_TABLE_HEIGHT,
        0,
      ),
    ),
    extent: null,
    width: TABLE_TENNIS_TABLE_WIDTH,
    depth: TABLE_TENNIS_TABLE_LENGTH,
  });
  builder.affordance({
    id: "net",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        TABLE_TENNIS_TABLE_HEIGHT +
          TABLE_TENNIS_TABLE_NET,
        0,
      ),
    ),
    extent: null,
  });
  for (const [id, z] of [
    ["end", -TABLE_TENNIS_TABLE_LENGTH / 2],
    ["far", TABLE_TENNIS_TABLE_LENGTH / 2],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          TABLE_TENNIS_TABLE_HEIGHT,
          z,
        ),
      ),
      extent: null,
    });

  // A competition table's assembly mass, nominal; it never moves.
  return builder.build(130);
}
