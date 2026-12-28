import type { IAutoMoviePartAssembly, IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cappedSleeve } from "../aid-parts/cappedSleeve";
import { sectionLoft } from "../string-forms/sectionLoft";
import { assertNear } from "../test/archetypes/assertNear";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { readObjects } from "../test/parts/readObjects";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";
import { declareObjectPart } from "./declareObjectPart";
import { rodPiece } from "./rodPiece";
import { turnedPiece } from "./turnedPiece";

const PLACE = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;

test("reads each turned station once to declare a weighed object", () => {
  let reads = 0;
  const station = (y: number) => ({
    y,
    get radius() {
      ++reads;
      return 1 + y;
    },
  });
  const body = turnedPiece([station(0), station(1), station(2)], { matter: "steel" });
  declareObjectPart({ kg: 1, pieces: { body } });
  assert.equal(reads, 3);
});

test("reads sleeve radii and loft sections only while declaring their shapes", () => {
  let radii = 0;
  let halves = 0;
  const station = (y: number) => ({
    y,
    get radius() {
      ++radii;
      return 1 + y;
    },
  });
  const sleeve = cappedSleeve(
    [station(0), station(1), station(2)],
    { radius: 0.5, open: "above", closed: 0.2 },
    { matter: "rubber" },
  );
  const neck = sectionLoft("xz", [0, 1, 2].map((at) => ({
    at,
    middle: 0,
    get half() {
      ++halves;
      return [1, 1 + at] as const;
    },
  })), { chamfer: 0.2, matter: "wood", at: [8, 0, 0] });
  readObjects({ group: declareObjectPart({ kg: 10, pieces: { sleeve, neck } }) }, ({ weigh }) =>
    assertNear(weigh("group").mass, 10, "sleeve and neck"));
  assert.deepEqual({ radii, halves }, { radii: 3, halves: 3 });
});

test("divides a measured mass by the solid volumes when a cylinder flares", () => {
  const pair = (radius: number) => declareObjectPart({
    kg: 16,
    pieces: {
      plain: rodPiece(1, 1, { matter: "steel" }),
      flared: turnedPiece([{ y: 0, radius: 1 }, { y: 1, radius }], {
        matter: "steel",
        at: [10, 0, 0],
      }),
    },
  });
  readObjects({ straight: pair(1), flared: pair(3) }, ({ weigh }) => {
    assertNear(weigh("straight").centre[0], 5, "equal cylinders");
    const { mass, centre } = weigh("flared");
    assertNear(mass, 16, "total mass");
    // The frustum has 13/3 times the volume of the other cylinder.
    assertNear(centre[0], 10 * 13 / 16, "flared end");
  });
});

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
