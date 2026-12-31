import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFeedingBottle } from "./AutoMovieArchetypeFeedingBottle";

test("ends a feeding bottle in its teat", () => {
  assertObjectPart(AutoMovieArchetypeFeedingBottle.part(), { kg: 0.22, size: [undefined, 0.18, undefined] });
  readObjects({ bottle: AutoMovieArchetypeFeedingBottle.part() }, ({ site }) => {
    assertTriple(site("bottle", "teat").at, [0, 0.18, 0], "tip");
    // Half way up the 15 cm barrel, on the side away from the face.
    const grip = site("bottle", "grip");
    assertTriple(grip.at, [0, 0.075, 0], "axis of the hold");
    assertTriple(grip.out, [0, 0, -1], "palm");
  });
});

test("weighs a bottle of another size with its teat inside its own mass", () =>
  readObjects(
    {
      light: AutoMovieArchetypeFeedingBottle.part({ height: 0.15, teatMass: 0.01 }),
      heavy: AutoMovieArchetypeFeedingBottle.part({ height: 0.15, teatMass: 0.03 }),
      stated: AutoMovieArchetypeFeedingBottle.part({ height: 0.15, teatMass: 0.03, kg: 0.1 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("heavy").mass - weigh("light").mass - 0.02) <= 1e-9);
      assert.ok(Math.abs(weigh("stated").mass - 0.1) <= 1e-9);
      assert.ok(weigh("light").mass < 0.08);
    },
  ));

test("subtracts milk mass from barrel and rejects excess milk", () => {
  const half = AutoMovieArchetypeFeedingBottle.part({
    height: 0.24,
    diameter: 0.07,
    teatLength: 0.04,
    teatDiameter: 0.03,
    kg: 0.2,
    teatMass: 0.015,
    milk: { mass: 0.12, level: 0.5 },
  });
  readObjects({ half }, ({ weigh }) => {
    assert.ok(Math.abs(weigh("half").mass - 0.08) <= 1e-9);
  });
  assert.throws(
    () =>
      readObjects(
        {
          bad: AutoMovieArchetypeFeedingBottle.part({
            height: 0.24,
            diameter: 0.07,
            teatLength: 0.04,
            teatDiameter: 0.03,
            kg: 0.2,
            teatMass: 0.015,
            milk: { mass: 0.3, level: 0.5 },
          }),
        },
        ({ weigh }) => weigh("bad"),
      ),
    /positive barrel mass/,
  );
});
