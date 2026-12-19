import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeStairs } from "./AutoMovieArchetypeStairs";

const FLIGHT: AutoMovieArchetypeStairs.IParams = {
  steps: 4,
  occupancy: "over50",
  riser: 0.15,
  tread: 0.3,
  railHeight: 0.9,
  railDiameter: 0.04,
  mass: 40,
};

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("puts each nosing one riser up and one tread on, the last onto a landing as deep as the flight is wide", (): void => {
  const stairs = requireArchetypeFixture(AutoMovieArchetypeStairs.create(FLIGHT));
  for (const k of [1, 2, 3, 4])
    near(stairs.affordance(`step${k}`).frame.translation, { x: 0, y: k * 0.15, z: (k - 1) * 0.3 });
  // IBC 1011.6: a landing as deep as the flight is wide, which need not pass 48 in.
  const depth: number = Math.min(stairs.dimensions.width!, 48 * AutoMovieArchetypeUnits.INCH);
  near(stairs.affordance("landing").frame.translation, { x: 0, y: 0.6, z: 0.9 + depth / 2 });
  assert.ok(Math.abs((stairs.affordance("landing").depth ?? NaN) - depth) <= 1e-12);
});

test("holds each rail's gripping top the rail height above every nosing, 1.5 in in from the flight's edge", (): void => {
  const stairs = requireArchetypeFixture(AutoMovieArchetypeStairs.create(FLIGHT));
  const radius: number = 0.02;
  const hyp: number = Math.hypot(0.15, 0.3);
  const half: number = stairs.dimensions.width! / 2;
  for (const side of ["leftRail", "rightRail"] as const) {
    const mid: IAutoMovieVector3 = stairs.affordance(side).frame.translation;
    // ADA 505.5: 1.5 in clear between the rail and the flight's edge, to the millimetre.
    assert.ok(
      Math.abs(half - (Math.abs(mid.x) + radius) - 1.5 * AutoMovieArchetypeUnits.INCH) <= 1e-3,
      `${side} ${mid.x}`,
    );
    for (const k of [1, 2, 3, 4]) {
      const z: number = (k - 1) * 0.3;
      const axis: number = mid.y + ((z - mid.z) * 0.15) / 0.3;
      // The grip's top lies the radius over the slope's cosine above its axis.
      assert.ok(Math.abs(axis + (radius * hyp) / 0.3 - (k * 0.15 + 0.9)) <= 1e-12, `${side} step ${k}`);
    }
  }
});

test("rails only the side asked for", (): void => {
  const stairs = requireArchetypeFixture(AutoMovieArchetypeStairs.create({ ...FLIGHT, rail: "left" }));
  const ids: string[] = stairs.parts.map(({ id }) => id);
  assert.ok(ids.includes("rail-left"));
  assert.equal(ids.some((id) => id.endsWith("-right")), false);
  const none = requireArchetypeFixture(AutoMovieArchetypeStairs.create({ ...FLIGHT, rail: "none" }));
  assert.equal(none.parts.some(({ id }) => id.startsWith("rail") || id.startsWith("post")), false);
});

test("refuses a flight of fewer than 2, more than 20 or a fractional number of risers", (): void => {
  for (const steps of [1, 21, 2.5])
    assertArchetypeRefused(
      AutoMovieArchetypeStairs.create({ ...FLIGHT, steps }),
      { axis: "steps", feasible: { kind: "range", minimum: 2, maximum: 20, unit: "", whole: true } },
      `${steps} risers`,
    );
});
