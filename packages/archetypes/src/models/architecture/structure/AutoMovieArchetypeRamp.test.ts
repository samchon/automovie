import assert from "node:assert/strict";
import { test } from "vitest";

import { RAMP_BUILD } from "../../../internal/building-access/RAMP_BUILD";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRamp } from "./AutoMovieArchetypeRamp";

// An ADA 405.2 steepest ramp, 1:12, rising 0.6 m over a 7.2 m run.
const RAMP: AutoMovieArchetypeRamp.IPartParams = {
  slope: 1 / 12,
  rise: 0.6,
  width: 1,
  railHeight: 0.9,
  railDiameter: 0.04,
  mass: 300,
};
const RUN: number = 0.6 * 12;

function near(
  actual: readonly [number, number, number],
  expected: readonly [number, number, number],
): void {
  assert.ok(
    Math.hypot(actual[0] - expected[0], actual[1] - expected[1], actual[2] - expected[2]) <= 1e-6,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("lays the slope contact mid-incline, its normal square to the rise over the run", (): void => {
  readPart(AutoMovieArchetypeRamp.part(RAMP), (ramp) => {
    const slope = ramp.port("slope");
    near(slope.at, [0, 0.3, RUN / 2]);
    const length: number = Math.hypot(RUN, 0.6);
    near(slope.out, [0, RUN / length, -0.6 / length]);
    near(ramp.port("top").at, [0, 0.6, RUN]);
  });
});

test("stands the landing on the floor at the top of the run, level with the rise", (): void => {
  readPart(AutoMovieArchetypeRamp.part(RAMP), (ramp) => {
    near(ramp.port("landing").at, [0, 0.6, RUN + RAMP_BUILD.landing / 2]);
  });
});

test("holds each rail's gripping top the rail height above the face, the whole width clear between them", (): void => {
  readPart(AutoMovieArchetypeRamp.part(RAMP), (ramp) => {
    const hyp: number = Math.hypot(RUN, 0.6);
    for (const [id, sign] of [
      ["leftRail", 1],
      ["rightRail", -1],
    ] as const) {
      const mid = ramp.port(id).at;
      assert.ok(Math.abs(sign * mid[0] - 0.02 - 0.5) <= 1e-6, `${id} ${mid[0]}`);
      // The grip's top lies the radius over the slope's cosine above its axis.
      assert.ok(Math.abs(mid[1] + (0.02 * hyp) / RUN - (mid[2] / 12 + 0.9)) <= 1e-6, id);
    }
  });
  readPart(
    AutoMovieArchetypeRamp.part({ ...RAMP, rail: "none", railHeight: undefined, railDiameter: undefined }),
    (bare) => {
      assert.ok(!bare.sites().includes("leftRail"));
      assert.ok(!bare.sites().includes("rightRail"));
    },
  );
});

test("builds a stated width under ADA 405.5's 915 mm and reports a nonpositive mass", (): void => {
  readPart(AutoMovieArchetypeRamp.part({ ...RAMP, width: 0.6 }), (narrow) => {
    assert.ok(Math.abs(narrow.port("leftRail").at[0] - 0.02 - 0.3) <= 1e-6);
  });
  refusePart(AutoMovieArchetypeRamp.part({ ...RAMP, mass: 0 }), /positive|mass/i);
});

test("honours one-sided rails, custom build and custom colors", (): void => {
  readPart(AutoMovieArchetypeRamp.part({ ...RAMP, rail: "left" }), (leftOnly) => {
    assert.ok(leftOnly.sites().includes("leftRail"));
    assert.ok(leftOnly.sites().includes("leftHandrail"));
    assert.ok(!leftOnly.sites().includes("rightRail"));
    assert.ok(!leftOnly.sites().includes("rightHandrail"));
  });
  readPart(AutoMovieArchetypeRamp.part({ ...RAMP, rail: "right" }), (rightOnly) => {
    assert.ok(rightOnly.sites().includes("rightRail"));
    assert.ok(rightOnly.sites().includes("rightHandrail"));
    assert.ok(!rightOnly.sites().includes("leftRail"));
    assert.ok(!rightOnly.sites().includes("leftHandrail"));
  });
  const colors = { ramp: "#887766", rail: "#223344" } as const;
  const fixture = openPartFixture({
    custom: AutoMovieArchetypeRamp.part({
      ...RAMP,
      build: { landing: 2.1, extension: 0.45 },
      colors,
    }),
  });
  try {
    near(fixture.port("custom", "landing").at, [0, 0.6, RUN + 1.05]);
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "custom" },
        { type: "scene" },
      ),
    );
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    assert.ok(hexes.has(colors.ramp) && hexes.has(colors.rail));
  } finally {
    fixture.close();
  }
});
