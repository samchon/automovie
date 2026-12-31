import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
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
      assert.ok(
        Math.abs(half - (Math.abs(mid[0]) + radius) - 1.5 * AutoMovieArchetypeUnits.INCH) <= 1e-3,
        `${side} ${mid[0]}`,
      );
      for (const k of [1, 2, 3, 4]) {
        const z: number = (k - 1) * 0.3;
        const axis: number = mid[1] + ((z - mid[2]) * 0.15) / 0.3;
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
    near(fixture.port("flight", "landing").at, [0, 0.72, 1.12]);
    assert.ok(!fixture.sites("flight").includes("leftHandrail"));
    const { min, max } = fixture.extent("flight");
    assert.ok(Math.abs(max.x - min.x - 1.4) <= 1e-6);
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

test("fits both handrails to under50 width and omits rail parts without them", (): void => {
  const params = {
    steps: 4, riser: 0.15, tread: 0.3, mass: 40, rail: "both", railHeight: 0.9, railDiameter: 0.04,
    occupancy: "under50", build: { clearance: 0.05, extension: 0.42 },
    colors: { steps: "#714133", rail: "#313131" },
  } as const;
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
      near(grip.along, [0, 1 / Math.sqrt(5), 2 / Math.sqrt(5)]);
      const top = parts.find(({ id }) => id.includes("rail-top-" + side));
      assert.ok(top);
      const rail = archetypeExtent(reader, "z", [top.id]);
      assert.ok(Math.abs(rail.low - 0.9) < 1e-6 && Math.abs(rail.high - 1.32) < 1e-6);
    }
    const result = fixture.compiler.model.compile({ target: "part-model", id: "bare" });
    const bare = requireArchetypeFixture(result);
    assert.ok(!bare.model.parts.some(({ id }) => /rail|post/.test(id)));
    assert.ok(!fixture.sites("bare").some((id) => /rail/i.test(id)));
  } finally {
    fixture.close();
  }
});

test("rails only the side asked for and refuses nonpositive mass or invalid step count", (): void => {
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, rail: "left" }), (stairs) => {
    assert.ok(stairs.sites().includes("leftHandrail"));
    assert.ok(!stairs.sites().includes("rightHandrail"));
  });
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, rail: "none" }), (stairs) => {
    assert.ok(!stairs.sites().includes("leftHandrail"));
    assert.ok(!stairs.sites().includes("rightHandrail"));
  });
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, tread: 0.22, riser: 0.21 }), (steep) => {
    near(steep.port("step4").at, [0, 0.84, 0.66]);
  });
  refusePart(AutoMovieArchetypeStairs.part({ ...FLIGHT, mass: 0 }), /positive|mass/i);
  refusePart(AutoMovieArchetypeStairs.part({ ...FLIGHT, steps: 1 }), /step/i);
});
