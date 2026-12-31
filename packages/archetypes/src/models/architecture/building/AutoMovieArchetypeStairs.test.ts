import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeStairs } from "./AutoMovieArchetypeStairs";

const FLIGHT: AutoMovieArchetypeStairs.IPartParams = {
  steps: 4,
  occupancy: "over50",
  riser: 0.15,
  tread: 0.3,
  railHeight: 0.9,
  railDiameter: 0.04,
  mass: 40,
  rail: "both",
};

const WIDTH: number = 1.118;

function near(
  actual: readonly [number, number, number],
  expected: readonly [number, number, number],
): void {
  assert.ok(
    Math.hypot(actual[0] - expected[0], actual[1] - expected[1], actual[2] - expected[2]) <= 1e-6,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("puts each nosing one riser up and one tread on, the last onto a landing as deep as the flight is wide", (): void => {
  const fixture = openPartFixture({ stairs: AutoMovieArchetypeStairs.part(FLIGHT) });
  try {
    for (const k of [1, 2, 3, 4])
      near(fixture.port("stairs", `step${k}`).at, [0, k * 0.15, (k - 1) * 0.3]);
    // IBC 1011.6: a landing as deep as the flight is wide, which need not pass 48 in.
    const depth: number = Math.min(WIDTH, 48 * AutoMovieArchetypeUnits.INCH);
    near(fixture.port("stairs", "landing").at, [0, 0.6, 0.9 + depth / 2]);
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "stairs" },
        { type: "affordances" },
      ),
    );
    const landing = affordances.find(({ id }) => id === "landing")!;
    assert.ok(Math.abs(landing.depth! - depth) <= 1e-6);
  } finally {
    fixture.close();
  }
});

test("holds each rail's gripping top the rail height above every nosing, 1.5 in in from the flight's edge", (): void => {
  readPart(AutoMovieArchetypeStairs.part(FLIGHT), (stairs) => {
    const radius: number = 0.02;
    const hyp: number = Math.hypot(0.15, 0.3);
    const half: number = WIDTH / 2;
    for (const side of ["leftHandrail", "rightHandrail"] as const) {
      const mid = stairs.port(side).at;
      // ADA 505.5: 1.5 in clear between the rail and the flight's edge, to the millimetre.
      assert.ok(
        Math.abs(half - (Math.abs(mid[0]) + radius) - 1.5 * AutoMovieArchetypeUnits.INCH) <= 1e-3,
        `${side} ${mid[0]}`,
      );
      for (const k of [1, 2, 3, 4]) {
        const z: number = (k - 1) * 0.3;
        const axis: number = mid[1] + ((z - mid[2]) * 0.15) / 0.3;
        // The grip's top lies the radius over the slope's cosine above its axis.
        assert.ok(
          Math.abs(axis + (radius * hyp) / 0.3 - (k * 0.15 + 0.9)) <= 1e-6,
          `${side} step ${k}`,
        );
      }
    }
  });
});

test("follows the right slope, landing and extension of a custom flight", (): void => {
  const flight = AutoMovieArchetypeStairs.part({
    ...FLIGHT,
    rail: "right",
    riser: 0.18,
    tread: 0.24,
    width: 1.4,
    landing: 0.8,
    build: { clearance: 0.08, extension: 0.95 },
    colors: { rail: "#336699", steps: "#663311" },
  });
  const fixture = openPartFixture({ flight });
  try {
    const grip = fixture.port("flight", "rightHandrail");
    near(grip.along, [0, 0.6, 0.8]);
    near(grip.out, [0, 0.8, -0.6]);
    near(grip.at, [-0.6, 1.235, 0.24]);
    near(fixture.port("flight", "rightHandrail").at, grip.at);
    near(fixture.port("flight", "landing").at, [0, 0.72, 1.12]);
    assert.ok(!fixture.sites("flight").includes("leftHandrail"));
    const { min, max } = fixture.extent("flight");
    assert.ok(Math.abs(max.x - min.x - 1.4) <= 1e-6);
    // The rail projects 150 mm beyond the landing. Its post must remain on the landing.
    assert.ok(Math.abs(max.z - 1.67) <= 1e-6);
    const ref = { target: "part-model", id: "flight" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const colors = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    assert.ok(colors.has("#336699") && colors.has("#663311"));
    const post = scene.parts.find(({ id }) => id.includes("post-high-right"));
    assert.ok(post);
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const footprint = archetypeExtent(reader, "z", [post.id]);
    assert.ok(footprint.low >= 0.72 && footprint.high <= 1.52);
    assert.ok(Math.abs(archetypeExtent(reader, "y", [post.id]).low - 0.72) <= 1e-6);
  } finally {
    fixture.close();
  }
});

test("fits both handrails to the under50 width and omits all rail dimensions without them", () => {
  const params = {
    steps: 4, riser: 0.15, tread: 0.3, mass: 40, rail: "both", railHeight: 0.9, railDiameter: 0.04,
    occupancy: "under50", build: { clearance: 0.05, extension: 0.42 },
    colors: { steps: "#714133", rail: "#313131" },
  } as const;
  const flight = prepareArchetype(AutoMovieArchetypeStairs.create({ ...params, id: "gallery" }, 6));
  assert.equal(flight.model.id, "gallery");
  assert.ok(Math.abs(archetypeExtent(flight.reader, "x").size - 0.914) <= 1e-6);
  assert.ok(Math.abs(Object.values(flight.model.masses).reduce((sum, kg) => sum + kg, 0) - 160) <= 1e-6);
  for (const color of Object.values(params.colors))
    assert.ok(flight.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  for (const step of [1, 2, 3, 4]) {
    const { x, y, z } = flight.site(`step${step}`);
    near([x, y, z], [0, step * 0.15, (step - 1) * 0.3]);
  }
  const fixture = openPartFixture({
    both: AutoMovieArchetypeStairs.part(params),
    bare: AutoMovieArchetypeStairs.part({ steps: 4, riser: 0.15, occupancy: "under50", rail: "none" }),
  });
  try {
    for (const id of ["both", "bare"]) {
      const { min, max } = fixture.extent(id);
      assert.ok(Math.abs(max.x - min.x - 0.914) <= 1e-6);
      near(fixture.port(id, "landing").at, [0, 0.6, 1.357]);
    }
    const ref = { target: "part-model", id: "both" } as const;
    const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const grip = fixture.port("both", side + "Handrail");
      near(grip.at, [sign * 0.387, 1.2 - 0.01 * Math.sqrt(5), 0.3]);
      const railCentre = flight.site(`${side}Handrail`);
      near([railCentre.x, railCentre.y, railCentre.z], grip.at);
      const topRun = archetypeExtent(flight.reader, "z", ["rail-top-" + side]);
      assert.ok(Math.abs(topRun.low - 0.9) < 1e-9 && Math.abs(topRun.high - 1.32) < 1e-9);
      near(grip.along, [0, 1 / Math.sqrt(5), 2 / Math.sqrt(5)]);
      const top = parts.find(({ id }) => id.includes("rail-top-" + side));
      assert.ok(top);
      const rail = archetypeExtent(reader, "z", [top.id]);
      assert.ok(Math.abs(rail.low - 0.9) < 1e-9 && Math.abs(rail.high - 1.32) < 1e-9);
    }
    const result = fixture.compiler.model.compile({ target: "part-model", id: "bare" });
    const bare = requireArchetypeFixture(result);
    assert.deepEqual(result.warnings ?? [], []);
    assert.ok(!bare.model.parts.some(({ id }) => /rail|post/.test(id)));
    assert.ok(!fixture.sites("bare").some((id) => /rail/i.test(id)));
    assert.ok(!Object.keys(bare.model.dimensions).some((id) => /rail|pitch|slant/i.test(id)));
  } finally {
    fixture.close();
  }
});

test("fits single rails and bare flights to both occupancy widths", () => {
  for (const [occupancy, width] of [["over50", 1.118], ["under50", 0.914]] as const)
    for (const rail of ["left", "right", "none"] as const) {
      const params = {
        occupancy, rail, steps: 4, riser: 0.15, tread: 0.3, mass: 40,
        ...(rail === "none" ? {} : { railHeight: 0.9, railDiameter: 0.04, build: { clearance: 0.05 } }),
      };
      const flight = prepareArchetype(AutoMovieArchetypeStairs.create(params, 6));
      assert.ok(Math.abs(archetypeExtent(flight.reader, "x").size - width) <= 1e-6);
      readPart(AutoMovieArchetypeStairs.part(params), (stairs) => {
        const landing = flight.site("landing");
        near([landing.x, landing.y, landing.z], [0, 0.6, 0.9 + width / 2]);
        near(stairs.port("landing").at, [0, 0.6, 0.9 + width / 2]);
        for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
          const name = `${side}Handrail` as const;
          assert.equal(stairs.sites().includes(name), side === rail);
          assert.equal(flight.model.parts.some(({ id }) => id === "rail-top-" + side), side === rail);
          if (side !== rail) continue;
          const centre = flight.site(name);
          const at = stairs.port(name).at;
          near(at, [sign * (width / 2 - 0.07), 1.2 - 0.01 * Math.sqrt(5), 0.3]);
          near([centre.x, centre.y, centre.z], at);
        }
      });
    }
});

test("rails only the side asked for", (): void => {
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, rail: "left" }), (stairs) => {
    assert.ok(stairs.sites().includes("leftHandrail"));
    assert.ok(!stairs.sites().includes("rightHandrail"));
  });
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, rail: "none" }), (stairs) => {
    assert.ok(!stairs.sites().includes("leftHandrail"));
    assert.ok(!stairs.sites().includes("rightHandrail"));
  });
});

test("builds a stated tread and riser outside IBC 1011.5.2's and reports a nonpositive riser mass", (): void => {
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, tread: 0.22, riser: 0.21 }), (steep) => {
    near(steep.port("step4").at, [0, 0.84, 0.66]);
  });
  refusePart(AutoMovieArchetypeStairs.part({ ...FLIGHT, mass: 0 }), /positive|mass/i);
});
