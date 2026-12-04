import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeSquashCourt } from "../../sport/AutoMovieArchetypeSquashCourt";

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
  const front: number = AutoMovieArchetypeSquashCourt.LENGTH / 2;
  builder.box(
    "frontWall",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeSquashCourt.WIDTH + 2 * wall,
      AutoMovieArchetypeSquashCourt.FRONT,
      wall,
    ),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeSquashCourt.FRONT / 2,
      front + wall / 2,
    ),
    { color: "#f4f4f0" },
  );
  builder.box(
    "backWall",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeSquashCourt.WIDTH + 2 * wall,
      AutoMovieArchetypeSquashCourt.BACK,
      wall,
    ),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeSquashCourt.BACK / 2,
      -front - wall / 2,
    ),
    { color: "#f4f4f0" },
  );
  for (const side of [-1, 1]) {
    const inner: number = (side * AutoMovieArchetypeSquashCourt.WIDTH) / 2;
    const outer: number =
      side * (AutoMovieArchetypeSquashCourt.WIDTH / 2 + wall);
    builder.convex(
      side < 0 ? "leftWall" : "rightWall",
      [inner, outer].flatMap((x: number): IAutoMovieVector3[] => [
        AutoMovieEngineVector3.create(x, 0, -front),
        AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeSquashCourt.BACK,
          -front,
        ),
        AutoMovieEngineVector3.create(x, 0, front),
        AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeSquashCourt.FRONT,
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
      AutoMovieArchetypeSquashCourt.WIDTH,
      AutoMovieArchetypeSquashCourt.TIN,
      0.02,
    ),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeSquashCourt.TIN / 2,
      front - 0.01,
    ),
    { color: "#c0392b" },
  );
  for (const [id, y, z] of [
    ["front", AutoMovieArchetypeSquashCourt.FRONT / 2, front],
    ["back", AutoMovieArchetypeSquashCourt.BACK / 2, -front],
    ["tin", AutoMovieArchetypeSquashCourt.TIN, front],
    ["t", 0, front - AutoMovieArchetypeSquashCourt.SHORT],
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
