import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { assertTriple } from "../archetypes/assertTriple";
import { openPartFixture } from "../archetypes/openPartFixture";
import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";

/** Where the ground is touched, away from the origin, metres. */
const SPOT = [1.5, 0, 2] as const;

/** How far the thing is lifted in the half second after it leaves the ground, metres. */
const LIFT: number = 0.3;

/**
 * Plant a thing on the ground by its `base` for half a second and lift it off after that.
 *
 * The ground carries it only while it is planted, and it then stands on the touched spot.
 */
export function assertPlantedOnGround(part: IAutoMoviePartAssembly): void {
  const { compiler, close } = openPartFixture({
    ground: AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 6, height: 0.1, depth: 6 },
        material: "concrete",
        weight: { type: "density", kgPerM3: 2200 },
      },
      ports: {
        base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0.05, 0], [0, 0, 0, 1]), "base"),
        spot: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([1.5, 0.05, 2], [0, 0, 0, 1]), "support"),
      },
    }),
    thing: part,
  });
  const reference = (id: string) =>
    ({ type: "reference", target: "part-model", id }) as const;
  const instant = (id: string, second: number) =>
    ({ type: "instant", id, at: { type: "second", second } }) as const;
  try {
    const play = requireArchetypeFixture(
      compiler.parts.scene({
        space: {
          type: "space",
          id: "yard",
          places: [
            {
              name: "ground",
              // The middle of the slab, whose upper face is the ground.
              frame: { xyz: [0, -0.05, 0], xyzw: [0, 0, 0, 1] },
              use: AutoMovieArchetypePart.use(reference("ground")),
            },
          ],
        },
        bodies: [
          {
            id: "ground",
            fixed: true,
            rig: reference("ground"),
            replaces: { path: ["ground"], iterations: [] },
          },
          { id: "thing", fixed: false, rig: reference("thing") },
        ],
        bindings: [],
        attachments: [
          {
            during: {
              type: "interval",
              from: { type: "instant", id: "step/planted" },
              to: { type: "instant", id: "step/lifted" },
            },
            support: { body: "ground", port: "spot" },
            base: { body: "thing", port: "base" },
          },
        ],
        statements: [
          {
            type: "group",
            id: "step",
            statements: [
              instant("planted", 0),
              instant("lifted", 0.5),
              instant("clear", 1),
              {
                type: "path",
                id: "raise",
                during: {
                  type: "interval",
                  from: { type: "instant", id: "lifted" },
                  to: { type: "instant", id: "clear" },
                },
                pace: { type: "even", ramp: 0.1 },
                course: {
                  type: "points",
                  in: { type: "world" },
                  frame: { type: "body", body: "thing" },
                  attitude: { type: "free" },
                  points: [0, LIFT].map((y) => ({ place: { x: SPOT[0], y, z: SPOT[2] } })),
                },
              },
            ],
          },
        ],
        seconds: 1,
        body: "thing",
        request: { ports: ["base"], controls: [] },
      }),
    );
    try {
      const at = (second: number, side?: "left" | "right") =>
        requireArchetypeFixture(play.world("thing", second, side));
      const planted = at(0.25);
      assert.equal(planted.support, "ground");
      assertTriple(planted.frame.xyz, SPOT, "planted", 1e-3);
      assert.equal(at(0.5, "left").support, "ground");
      const lifted = at(0.75);
      assert.equal(lifted.support, undefined);
      assertTriple(lifted.frame.xyz, [SPOT[0], LIFT / 2, SPOT[2]], "lifted", 1e-3);
    } finally {
      play.close();
    }
  } finally {
    close();
  }
}
