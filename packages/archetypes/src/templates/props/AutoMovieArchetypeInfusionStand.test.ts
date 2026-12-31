import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { stationerySite } from "../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { prepareMobilityAid } from "../../internal/test/equipment-parts/prepareMobilityAid";
import { readTreads } from "../../internal/test/equipment-parts/readTreads";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { nameInput } from "../../internal/test/part-changes/nameInput";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeInfusionStand } from "./AutoMovieArchetypeInfusionStand";

const HEIGHT = AutoMovieArchetypeInfusionStand.BANDS.height as IAutoMovieModelBand;
const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/** From the axis to the axle of a castor and to its upright pin, metres. */
const [AXLE, PIN] = [(0.63 - 0.075) / 2, (0.63 - 0.075) / 2 - 0.02];

// Of the five castors of 75 by 24 mm, one points to `+Z`. Those at 72 degrees reach farthest to
// the sides and those at 144 degrees farthest back.
test("stands the infusion stand on its castors and moves every joint", () =>
  assertObjectPart(AutoMovieArchetypeInfusionStand.part(), {
    kg: 12,
    size: [
      2 * (0.315 * sine(72) + 0.012 * cosine(72)),
      (1.43 + 2.26) / 2,
      0.315 + 0.315 * cosine(36) + 0.012 * sine(36),
    ],
    tolerance: 1e-3,
    bare: [0, 1, 2, 3, 4].flatMap((index) => [`castorSwivel${index}`, `castorRoll${index}`]),
  }));

test("draws the published heights of the infusion stand", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeInfusionStand.part(drawn), {
    height: { band: HEIGHT, read: ({ site }) => site("hook")[1] },
    width: { band: trialBand(0.5, 0.7), read: ({ extent }) => 2 * extent.max.z },
  }));

test("raises the hooks of the infusion stand over the tube that a hand pushes", () =>
  readObjects({ stand: AutoMovieArchetypeInfusionStand.part({ height: 1.5 }) }, ({ site }) => {
    const raised = { extension: 0.4 };
    assertTriple(site("stand", "hook", raised).at, [0, 1.9, 0], "top");
    // The bag hangs on the arm 30 mm under the top, in the corner before the bent tip.
    assertTriple(site("stand", "bagHook0", raised).at, [0, 1.873, 0.067], "front hook");
    assertTriple(site("stand", "bagHook1", raised).at, [0.067, 1.873, 0], "left hook");
    assertTriple(site("stand", "bagHook2", raised).at, [0, 1.873, -0.067], "back hook");
    assertTriple(site("stand", "bagHook3", raised).at, [-0.067, 1.873, 0], "right hook");
    // The legs of 33.7 mm run 10 mm over the castors.
    assertTriple(site("stand", "grip", raised).at, [0, 0.10185 + 0.6, 0], "outer tube");
    for (const beyond of [{ extension: 0.77 }, { extension: -0.08 }])
      assert.throws(() => site("stand", "hook", beyond), "it stays between 1.43 and 2.26 m");
  }));

test("swivels a castor of the infusion stand about its own pin", () =>
  readObjects({ stand: AutoMovieArchetypeInfusionStand.part() }, ({ port }) => {
    const axle = (index: number, values = {}) =>
      port("stand", `joint:castorRoll${index}`, values);
    assertTriple(axle(0).at, [0, 0.0375, AXLE], "front castor");
    const turned = axle(0, { castorSwivel0: 90 });
    assertTriple(turned.at, [0.02, 0.0375, PIN], "front castor turned to the left");
    assertTriple(turned.out, [0, 0, -1], "its axle turns with it");
    const beside = [AXLE * sine(72), 0.0375, AXLE * cosine(72)] as const;
    assertTriple(axle(1, { castorSwivel0: 90 }).at, beside, "the next castor stays");
  }));

test("rolls the infusion stand on as many castors as it has legs", () => {
  const treads = readTreads(AutoMovieArchetypeInfusionStand.part({ build: { legs: 4, castor: 0.1 } }));
  assert.equal(treads.length, 4);
  for (const { material, radius, width } of treads) {
    assert.equal(material, "plastic");
    assert.ok(Math.abs(radius - 0.05) <= 1e-9 && Math.abs(width - 0.024) <= 1e-9);
  }
});

test("weighs an infusion stand of the published sizes by its matter", () =>
  readObjects({ same: AutoMovieArchetypeInfusionStand.part({ width: 0.63 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 12) <= 0.2, `${mass} kg`);
  }));

test("sets the infusion stand tube diameter apart from hook height and base width", () => {
  const settings = { height: 1.8, width: 0.68, diameter: 0.04 };
  const colors = { metal: "#9baaac", castors: "#2b3245" };
  const { reader, model } = prepareMobilityAid(equipment.AutoMovieArchetypeInfusionStand.create({
    sizes: "specimen", ...settings, mass: 13, colors, build: { legs: 4, hooks: 2, base: 9.5 },
  }), 13, colors, {
    metal: [
      "outerTube", "innerTube", "hookArm-0", "hookArm-1", "hookTip-0", "hookTip-1",
      ...[0, 1, 2, 3].flatMap((i) => [`leg-${i}`, `castorYoke-${i}`, `castorArm-${i}`, `castorPin-${i}`]),
    ],
    castors: ["castor-0", "castor-1", "castor-2", "castor-3"],
  });
  assert.equal(stationerySite(model, "grip").aperture, 0.04);
  assert.equal(stationerySite(model, "tubeGrip").aperture, 0.025);
  assertNear(stationerySite(model, "hook").frame.translation.y, 1.8, "raised pole");
  assertNear(stationerySite(model, "bagHook1").frame.translation.z, -0.067, "back hook");
  assert.equal(reader.joints.filter(({ id }) => id.startsWith("castorRoll")).length, 4);
  const masses = Object.entries(model.masses).filter(([id]) => /leg|castor/.test(id));
  assertNear(masses.reduce((total, [, mass]) => total + mass, 0), 9.5, "four legs and forks together");
  const part = AutoMovieArchetypeInfusionStand.part({ ...settings, build: { legs: 4, hooks: 2 }, kg: 13 });
  readPartPieces(part, (piece) => {
    assertNear(piece("outerTube").x.size, 0.04, "outer tube");
    assertNear(piece("innerTube").x.size, 0.025, "inner tube");
  });
  readObjects({ stand: part }, ({ site, port, weigh }) => {
    assertNear(weigh("stand").mass, 13, "weighed stand");
    assertTriple(port("stand", "axle1").at, [0.3025, 0.0375, 0], "side axle");
    assertTriple(site("stand", "bagHook1", { extension: 0.2 }).at, [0, 1.973, -0.067], "lifted hook");
  });
  readPart(part, (reader) => reader.omits("castorRoll4", "castorSwivel4"));
});

test("keeps every repeated infusion stand wheel independent of its neighbours", () => {
  for (const legs of [4, 5]) {
    const stand = AutoMovieArchetypeInfusionStand.part({ build: { legs } });
    const treads = readTreads(stand);
    assert.equal(treads.length, legs);
    const fixture = openPartFixture({ low: AutoMovieArchetypePart.use(stand), high: AutoMovieArchetypePart.use(stand, { detail: "high" }) });
    try {
      for (let index = 0; index < legs; ++index) {
        const axle = `axle${index}`;
        const before = fixture.port("low", axle);
        for (const angle of [27, 90]) {
          const state = { [`castorRoll${index}`]: angle };
          const spun = fixture.port("low", axle, state);
          const high = fixture.port("high", axle, state);
          assertTriple(spun.at, before.at, "stationary axle");
          assert.notDeepEqual(spun.along, before.along);
          assertTriple(high.along, spun.along, "same roll in both details");
          const turn = { [`castorSwivel${index}`]: angle };
          const steered = fixture.port("low", axle, turn);
          assert.notDeepEqual(steered.at, before.at);
          assertTriple(fixture.port("high", axle, turn).at, steered.at, "same swivel in both details");
        }
      }
    } finally {
      fixture.close();
    }
    readObjects({ stand }, ({ port }) => {
      for (let index = 0; index < legs; ++index) {
        const axle = `axle${index}`;
        const rest = port("stand", axle);
        assertNear(rest.at[1], 0.0375, "wheel centre");
        const pose = { [`castorSwivel${index}`]: 90, [`castorRoll${index}`]: 30 };
        const moved = port("stand", axle, pose);
        assert.notDeepEqual(moved.at, rest.at);
        assertTriple(moved.at, port("stand", `joint:castorRoll${index}`, pose).at, "carried wheel");
        const other = `axle${(index + 1) % legs}`;
        assertTriple(port("stand", other, pose).at, port("stand", other).at, "neighbour");
      }
    });
  }
});

test("accepts an infusion stand without hangers but requires a base and a usable slide", () => {
  readPart(AutoMovieArchetypeInfusionStand.part({ build: { hooks: 0 } }), (reader) => {
    assert.ok(reader.sites().includes("hook"));
    assert.deepEqual(reader.sites().filter((id) => id.startsWith("bagHook")), []);
  });
  refusePart(AutoMovieArchetypeInfusionStand.part({ build: { legs: 0 } }), /below the least count 1/);
  refusePart(AutoMovieArchetypeInfusionStand.part({ build: { hooks: 1.5 } }), /whole number/);
  refusePart(AutoMovieArchetypeInfusionStand.part({ height: 2.4 }), /inner tube slides between/);
  refusePart(nameInput((diameter) => AutoMovieArchetypeInfusionStand.part({ diameter }), "m", 0.02), /inner tube runs in the outer/);
});

test("carries the infusion stand slider and hook around a rotated mounting hinge", () => {
  const stand = AutoMovieArchetypeInfusionStand.part({ height: 1.8 });
  const arm = (seat: string) => AutoMovieArchetypePart.assemble({
    base: "wall",
    uses: {
      wall: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        stud: {
          frame: { xyz: [0.1, 0.2, 0.3], xyzw: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] },
          accepts: "support",
        },
      })),
      stand: AutoMovieArchetypePart.use(stand),
    },
    joins: { swing: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("wall", "stud"), AutoMovieArchetypePart.ref("stand", seat), [0, 90]) },
    controls: { turn: { joint: "swing" }, raise: AutoMovieArchetypePart.ref("stand", "extension") },
    sites: { hanging: AutoMovieArchetypePart.ref("stand", "bagHook0") },
    groups: [{
      index: "wheel",
      count: { name: "castors", value: 5, least: 1, reason: "Each leg carries a castor." },
      each: {
        ports: { "wheel{wheel}": AutoMovieArchetypePart.ref("stand", "axle{wheel}") },
        controls: {
          "steer{wheel}": AutoMovieArchetypePart.ref("stand", "castorSwivel{wheel}"),
          "spin{wheel}": AutoMovieArchetypePart.ref("stand", "castorRoll{wheel}"),
        },
      },
    }],
  });
  for (const detail of ["low", "high"] as const)
    readPart(AutoMovieArchetypePart.use(arm("base"), { detail }), (reader) => {
      const steered = { steer0: 90, raise: 0.2 };
      const spun = { ...steered, spin0: 30 };
      const before = reader.port("wheel0", steered);
      const after = reader.port("wheel0", spun);
      assertTriple(after.at, [0.12, 0.2 - PIN, 0.3375], "steered axle at the wall");
      assertTriple(after.out, [0, 1, 0], "axle direction at the wall");
      assert.notDeepEqual(after.along, before.along);
      assertTriple(reader.port("wheel4", spun).at, reader.port("wheel4").at, "last wheel stays");
      assertTriple(reader.port("wheel0", { ...spun, turn: 90 }).at,
        [0.1 + PIN, 0.22, 0.3375], "steered axle around the stud");
      reader.omits("steer5", "spin5");
    });
  readObjects({ arm: arm("base") }, ({ site }) => {
    assertTriple(site("arm", "hanging").at, [0.1, 0.133, 2.073], "hook off the wall");
    const midway = site("arm", "hanging", { turn: 45, raise: 0.1 });
    const offset = 0.067 * Math.SQRT1_2;
    assertTriple(midway.at, [0.1 + offset, 0.2 - offset, 2.173], "hook halfway round the stud");
    assertTriple(midway.out, [0, 0, 1], "slide follows the wall stud");
    const lifted = { turn: 90, raise: 0.2 };
    assertTriple(site("arm", "hanging", lifted).at, [0.167, 0.2, 2.273], "raised along the stud");
    assertTriple(site("arm", "hanging", lifted).out, [0, 0, 1], "mount axis");
  });
  refusePart(arm("missing"), /stand.*no port "missing"/);
});
