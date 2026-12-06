import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeSquashCourt } from "../../sport/AutoMovieArchetypeSquashCourt";
import { SQUASH_COURT_BACK } from "./SQUASH_COURT_BACK";
import { SQUASH_COURT_FRONT } from "./SQUASH_COURT_FRONT";
import { SQUASH_COURT_LENGTH } from "./SQUASH_COURT_LENGTH";
import { SQUASH_COURT_SHORT } from "./SQUASH_COURT_SHORT";
import { SQUASH_COURT_TIN } from "./SQUASH_COURT_TIN";
import { SQUASH_COURT_WIDTH } from "./SQUASH_COURT_WIDTH";

/**
 * A singles squash court at the World Squash Federation's dimensions: the floor
 * 9.75 m long along Z and 6.4 m wide along X, the front wall at +Z standing to
 * its 4.57 m out line, the side walls falling from it to the back wall's 2.13 m
 * out line, and the tin's top 48 cm above the floor across the front wall.
 */
export function createSquashCourtArchetype(
  params: AutoMovieArchetypeSquashCourt.IParams = {},
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypeSquashCourt.Affordance, never> {
  const draw: AutoMovieArchetypeDrawSession<never> =
    new AutoMovieArchetypeDrawSession("squashCourt", {}, seed, {});
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSquashCourt.Affordance,
    never
  > = new AutoMovieArchetypeBuilder({
    material: "concrete",
    id: params.id,
    name: "squash court",
    draw,
  });
  const wall: number = 0.1;
  const front: number = SQUASH_COURT_LENGTH / 2;
  builder.box(
    "frontWall",
    AutoMovieEngineVector3.create(
      SQUASH_COURT_WIDTH + 2 * wall,
      SQUASH_COURT_FRONT,
      wall,
    ),
    AutoMovieEngineVector3.create(
      0,
      SQUASH_COURT_FRONT / 2,
      front + wall / 2,
    ),
    { color: "#f4f4f0" },
  );
  builder.box(
    "backWall",
    AutoMovieEngineVector3.create(
      SQUASH_COURT_WIDTH + 2 * wall,
      SQUASH_COURT_BACK,
      wall,
    ),
    AutoMovieEngineVector3.create(
      0,
      SQUASH_COURT_BACK / 2,
      -front - wall / 2,
    ),
    { color: "#f4f4f0" },
  );
  for (const side of [-1, 1]) {
    const inner: number = (side * SQUASH_COURT_WIDTH) / 2;
    const outer: number =
      side * (SQUASH_COURT_WIDTH / 2 + wall);
    builder.convex(
      side < 0 ? "leftWall" : "rightWall",
      [inner, outer].flatMap((x: number): IAutoMovieVector3[] => [
        AutoMovieEngineVector3.create(x, 0, -front),
        AutoMovieEngineVector3.create(
          x,
          SQUASH_COURT_BACK,
          -front,
        ),
        AutoMovieEngineVector3.create(x, 0, front),
        AutoMovieEngineVector3.create(
          x,
          SQUASH_COURT_FRONT,
          front,
        ),
      ]),
      undefined,
      { color: "#f4f4f0" },
    );
  }
  builder.box(
    "tin",
    AutoMovieEngineVector3.create(
      SQUASH_COURT_WIDTH,
      SQUASH_COURT_TIN,
      0.02,
    ),
    AutoMovieEngineVector3.create(
      0,
      SQUASH_COURT_TIN / 2,
      front - 0.01,
    ),
    { color: "#c0392b" },
  );
  for (const [id, y, z] of [
    ["front", SQUASH_COURT_FRONT / 2, front],
    ["back", SQUASH_COURT_BACK / 2, -front],
    ["tin", SQUASH_COURT_TIN, front],
    ["t", 0, front - SQUASH_COURT_SHORT],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, y, z),
      ),
      extent: null,
    });

  // A built court's nominal assembly mass; it never moves.
  return builder.build(20000);
}
