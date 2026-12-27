import type { IAutoMoviePartAssembly, IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { readObjects } from "../test/parts/readObjects";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";
import { declareObjectPart } from "./declareObjectPart";
import { rodPiece } from "./rodPiece";

const PLACE = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;

/** The middle of a wheel whose axle runs along `+X`. */
const wheelAt = (at: IObjectPart.Point): Pick<IObjectPart.IPlaced, "at" | "turn"> => ({
  at,
  turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
});

/** A tyre 10 cm across and 3 cm wide that leaves 5 mm at one end off the ground. */
const caster: IAutoMoviePartAssembly = declareObjectPart({
  pieces: {
    tyre: rodPiece(0.05, 0.03, { matter: "rubber", ...wheelAt([0, 0.05, 0]), on: "roll" }),
  },
  moves: { roll: { type: "hinge", range: "endless", ...wheelAt([0, 0.05, 0]) } },
  bands: { road: { on: "roll", radius: 0.05, interval: [-0.01, 0.015], matter: "rubber" } },
});

/** Its own front wheel, a caster that shows its tread and one that keeps it to itself. */
const trolley: IAutoMoviePartAssembly = declareObjectPart({
  pieces: {
    wheel: rodPiece(0.08, 0.04, { matter: "wood", ...wheelAt([0, 0.08, 0.3]), on: "roll" }),
  },
  moves: { roll: { type: "hinge", range: "endless", ...wheelAt([0, 0.08, 0.3]) } },
  components: {
    rear: { part: caster, at: [0, 0, -0.3], bands: { rearRoad: "road" } },
    spare: { part: caster, at: [0, 0.5, 0] },
  },
  bands: { frontRoad: { on: "roll", radius: 0.08, interval: [-0.02, 0.02], matter: "wood" } },
});

test("rolls on the treads that an object states and on those it shows of its components", () => {
  readObjects({ trolley }, ({ compiler }) => {
    const { motion } = requireArchetypeFixture(
      compiler.staging.compile({
        staging: {
          type: "staging",
          id: "parked",
          end: { type: "instant", id: "end" },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.80665, z: 0 },
          clearance: null,
          bodies: [
            {
              id: "trolley",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: "trolley" },
              start: { in: { type: "world" }, place: PLACE },
            },
          ],
          statements: [{ type: "instant", id: "end", at: { type: "second", second: 1 } }],
        },
      }),
    );
    const { rig } = motion.bodies[0]!.rig;
    const rolling: readonly string[] = (rig.sites ?? []).flatMap(
      ({ rolls, surface }: IAutoMovieRigSite): string[] =>
        rolls !== undefined && surface.type === "solid" ? [surface.solid] : [],
    );
    const treads = rig.links
      .flatMap(({ solids }) => solids ?? [])
      .flatMap((solid) =>
        solid.kind === "cylinder" && solid.id !== undefined && rolling.includes(solid.id)
          ? [{ material: solid.material, radius: solid.radius, width: 2 * solid.halfLength }]
          : [],
      )
      .sort((a, b) => a.radius - b.radius);
    assert.deepEqual(
      treads.map(({ material, radius }) => [material, radius]),
      [
        ["rubber", 0.05],
        ["wood", 0.08],
      ],
    );
    assert.ok(Math.abs(treads[0]!.width - 0.025) <= 1e-12);
    assert.ok(Math.abs(treads[1]!.width - 0.04) <= 1e-12);
  });
});
