import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CHAIN_INPUTS } from "../../../executable/cases/internal/CHAIN_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";

/** The links between the sections of the fish. */
const LINKS: number = CHAIN_INPUTS.fish.sections.length - 1;

describe("AutoMovieArchetypeFish", (): void => {
  // The ends of the Missouri Department of Conservation's 254 to 381 mm.
  test.each([0.254, 0.381])("is %s m from snout to tail and weighs by FishBase's relation", (stated): void => {
    // FishBase, Oncorhynchus mykiss: W = 0.00933 L^3.03, grams from centimetres.
    const grams: number = 0.00933 * AutoMovieGeometryMath.pow(stated * 100, 3.03);
    const massKg: number = grams / 1000;
    const { model, reader } = prepareArchetype(
      AutoMovieArchetypeFish.create({ ...CHAIN_INPUTS.fish, length: stated, peduncle: 0.21 }, 13),
      { tables: ["extent"] },
    );
    assert.ok(Math.abs(model.properties!.mass - massKg) <= 1e-12, "drawn mass");
    const body = archetypeExtent(reader, "z");
    assertNear(body.high, 0, "snout");
    assertNear(body.low, -stated, "tail");
    assertNear(archetypeExtent(reader, "y").low, 0, "belly");
    // Reuse the measured mass on an independently mounted part.
    const fish = AutoMovieArchetypeFish.part({
      ...CHAIN_INPUTS.fish,
      length: stated,
      peduncle: 0.21,
      massKg,
    });
    const fixture = openPartFixture({ fish });
    try {
      const extent = fixture.extent("fish");
      const tail = fixture.port("fish", "tailTip").at;
      assert.ok(Math.abs(extent.max.z) <= 1e-9, `snout ${extent.max.z}`);
      assert.ok(Math.abs(tail[2] + stated) <= 1e-9, `tailTip ${tail[2]} vs -${stated}`);
      assert.ok(Math.abs(extent.max.z - extent.min.z - stated) <= 1e-9, `length ${extent.max.z - extent.min.z}`);
      assert.ok(Math.abs(fixture.weigh("fish").mass - massKg) <= 1e-12, "mass");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ fish });
  });

  test.each(["low", "high"] as const)("keeps the specimen's mass and dorsal mount in %s detail", (detail) => {
    for (const dorsal of [1, 3, 5]) {
      const { model, reader } = prepareArchetype(
        AutoMovieArchetypeFish.create({
          ...CHAIN_INPUTS.fish, detail, sizes: "specimen", mass: 0.49, peduncle: 0.21,
          build: { bend: 28, finBeat: 32, dorsal },
        }, 13),
        { tables: ["extent", "pose"] },
      );
      assertNear(model.properties!.mass, 0.49, "specimen mass");
      const fins = model.parts.filter(({ name }) => name === "dorsal-fin").map(({ id }) => id);
      assert.ok(fins.length > 0);
      const { high, low } = archetypeExtent(reader, "z", fins);
      assertNear(high, -0.035 * dorsal, "dorsal root");
      assertNear(low, -0.035 * (dorsal + 1), "dorsal trailing edge");
      for (let i = 1; i < LINKS; i++) {
        const joint = reader.joints.find(({ id }) => id === `segment${i}`);
        assert.deepEqual(joint?.axes.map(({ range }) => range), [[-28, 28]]);
        for (const angle of [-28, -14, 14, 28]) {
          const moved = archetypeExtent(reader, "x", fins, { [`segment${i}`]: [angle] });
          const reach = Math.max(Math.abs(moved.low), Math.abs(moved.high));
          if (i > dorsal) assertNear(reach, CHAIN_INPUTS.fish.finThickness / 2, "later hinge");
          else assert.ok(reach > CHAIN_INPUTS.fish.finThickness, `segment${i} carries the dorsal fin`);
        }
      }
      for (const id of ["leftPectoral", "rightPectoral"]) {
        const joint = reader.joints.find((entry) => entry.id === id);
        assert.deepEqual(joint?.axes.map(({ range }) => range), [[-32, 32]]);
      }
    }
  });

  test("reports an off-body dorsal station and draws the fin on the nearest hinge", () => {
    const compiler = archetypeFamilyCompiler.model;
    for (const [dorsal, nearest] of [[0, 1], [6, 5]] as const) {
      const result = compiler.compile(AutoMovieArchetypeFish.create({
        ...CHAIN_INPUTS.fish, peduncle: 0.21, build: { dorsal },
      }, 13));
      assert.ok(requireDrawnFaults(result).some(({ reason }) =>
        reason.includes("The dorsal fin stands on a link behind the head's.")));
      assert.ok(result.value);
      const { model } = result.value;
      assert.equal(model.dimensions.dorsal, dorsal);
      const fins = model.parts.filter(({ name }) => name === "dorsal-fin").map(({ id }) => id);
      assert.ok(fins.length > 0);
      const reader = requireArchetypeFixture(compiler.prepare(result.value, { tables: ["extent"], sites: [] }));
      assertNear(archetypeExtent(reader, "z", fins).high, -0.035 * nearest, "reported dorsal mount");
    }
  });

  test("chains equal segment hinges head to tail and beats pectoral fins", (): void => {
    const fish = AutoMovieArchetypeFish.part({
      ...CHAIN_INPUTS.fish,
      length: 0.3,
      peduncle: 0.21,
    });
    const fixture = openPartFixture({ fish });
    try {
      const restTail = fixture.port("fish", "tailTip").at;
      for (let k: number = 1; k < LINKS; ++k) {
        const bent = fixture.port("fish", "tailTip", { [`segment${k}`]: 20 }).at;
        assert.ok(Math.abs(bent[0] - restTail[0]) > 1e-4, `segment${k} deflects tail`);
      }
    } finally {
      fixture.close();
    }
    assertPartDetail(fish, {
      ports: ["tailTip"],
      state: { segment1: 15, leftPectoral: 20, rightPectoral: -20 },
      label: "Fish",
    });
  });
});

test("carries the dorsal root on its oval link even when the chain has a single link", () => {
  const sections = [
    { width: 0.02, depth: 0.03 }, { width: 0.04, depth: 0.07 }, { width: 0.03, depth: 0.05 },
  ];
  const fixture = openPartFixture({
    short: AutoMovieArchetypeFish.part({ sections: sections.slice(0, 2), peduncle: 0.12 }),
    bent: AutoMovieArchetypeFish.part({ sections, peduncle: 0.12 }),
  });
  try {
    const root = fixture.port("short", "dorsalRoot").at;
    assert.ok(Math.abs(root[1] - 0.035) < 1e-9 && Math.abs(root[2] + 0.12) < 1e-9);
    const turn = fixture.port("bent", "dorsalRoot", { segment1: 20 }).at;
    assert.ok(Math.abs(turn[0] + 0.06 * Math.sin(Math.PI / 9)) < 1e-9);
    assert.ok(Math.abs(turn[1] - 0.025) < 1e-9);
  } finally {
    fixture.close();
  }
});
