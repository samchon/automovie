import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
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
    for (const side of ["leftRail", "rightRail"] as const) {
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

test("rails only the side asked for", (): void => {
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, rail: "left" }), (stairs) => {
    assert.ok(stairs.sites().includes("leftRail"));
    assert.ok(!stairs.sites().includes("rightRail"));
  });
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, rail: "none" }), (stairs) => {
    assert.ok(!stairs.sites().includes("leftRail"));
    assert.ok(!stairs.sites().includes("rightRail"));
  });
});

test("builds a stated tread and riser outside IBC 1011.5.2's and reports a nonpositive riser mass", (): void => {
  readPart(AutoMovieArchetypeStairs.part({ ...FLIGHT, tread: 0.22, riser: 0.21 }), (steep) => {
    near(steep.port("step4").at, [0, 0.84, 0.66]);
  });
  refusePart(AutoMovieArchetypeStairs.part({ ...FLIGHT, mass: 0 }), /positive|mass/i);
});
