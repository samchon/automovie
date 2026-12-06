import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypePadelCourt } from "../../sport/AutoMovieArchetypePadelCourt";
import { PADEL_COURT_LENGTH } from "./PADEL_COURT_LENGTH";
import { PADEL_COURT_NET } from "./PADEL_COURT_NET";
import { PADEL_COURT_STEP } from "./PADEL_COURT_STEP";
import { PADEL_COURT_WALL } from "./PADEL_COURT_WALL";
import { PADEL_COURT_WIDTH } from "./PADEL_COURT_WIDTH";

/**
 * A padel court at the International Padel Federation's dimensions: the playing
 * area 20 m long along Z and 10 m wide along X, divided by a net 88 cm high at
 * its centre, closed at each end by a back wall 3 m high and on each side by a
 * wall 3 m high for the first 2 m from the back wall and 2 m high for the next
 * 2 m.
 */
export function createPadelCourtArchetype(
  params: AutoMovieArchetypePadelCourt.IParams = {},
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypePadelCourt.Affordance, never> {
  const draw: AutoMovieArchetypeDrawSession<never> =
    new AutoMovieArchetypeDrawSession("padelCourt", {}, seed, {});
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePadelCourt.Affordance,
    never
  > = new AutoMovieArchetypeBuilder({
    material: "glass",
    id: params.id,
    name: "padel court",
    draw,
  });
  const sheet: number = 0.012;
  const end: number = PADEL_COURT_LENGTH / 2;
  builder.box(
    "net",
    AutoMovieEngineVector3.create(
      PADEL_COURT_WIDTH,
      PADEL_COURT_NET,
      0.004,
    ),
    AutoMovieEngineVector3.create(0, PADEL_COURT_NET / 2, 0),
    { color: "#202020" },
  );
  for (const z of [-1, 1]) {
    const name: string = z < 0 ? "near" : "far";
    builder.box(
      `${name}BackWall`,
      AutoMovieEngineVector3.create(
        PADEL_COURT_WIDTH,
        PADEL_COURT_WALL,
        sheet,
      ),
      AutoMovieEngineVector3.create(
        0,
        PADEL_COURT_WALL / 2,
        z * (end + sheet / 2),
      ),
      { color: "#cfe3ea" },
    );
    for (const x of [-1, 1])
      for (const [part, height, from] of [
        ["high", PADEL_COURT_WALL, 0],
        ["low", PADEL_COURT_STEP, 2],
      ] as const)
        builder.box(
          `${name}${x < 0 ? "Left" : "Right"}${part === "high" ? "High" : "Low"}`,
          AutoMovieEngineVector3.create(sheet, height, 2),
          AutoMovieEngineVector3.create(
            x * (PADEL_COURT_WIDTH / 2 + sheet / 2),
            height / 2,
            z * (end - from - 1),
          ),
          { color: "#cfe3ea" },
        );
  }
  builder.affordance({
    id: "net",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, PADEL_COURT_NET, 0),
    ),
    extent: null,
  });
  for (const [id, z] of [
    ["end", -end],
    ["far", end],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, z),
      ),
      extent: null,
    });

  // A built court's nominal assembly mass; it never moves.
  return builder.build(8000);
}
