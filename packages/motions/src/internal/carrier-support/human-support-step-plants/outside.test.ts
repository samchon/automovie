import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface } from "./ISurface";
import { outside } from "./outside";
import { StepPlantsFixture } from "../../test/motions/StepPlantsFixture";

/** An unrotated deck 0.6 m wide and 1.2 m deep about the origin. */
const DECK: ISurface = {
  origin: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  width: 0.6,
  depth: 1.2,
};

/** A sole spanning the given local x and z ranges. */
function sole(
  x: readonly [number, number],
  z: readonly [number, number],
): IAutoMovieVector3[] {
  return [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[0], y: 0, z: z[1] },
    { x: x[1], y: 0, z: z[1] },
  ];
}

describe("outside", () => {
  test("moves an overlapping sole clear of the deck's front or back", () => {
    const over: IAutoMovieVector3[] = sole([-0.1, 0.1], [0.4, 0.7]);
    // Forward: the sole's back reaches the front edge at +0.6.
    assert.ok(Math.abs(outside(DECK, over, true) - 0.2) < 1e-12);
    // Backward: the sole's front reaches the back edge at -0.6.
    assert.ok(Math.abs(outside(DECK, over, false) - -1.3) < 1e-12);
  });

  test("leaves a sole that already clears the deck", () => {
    for (const clear of [
      sole([0.3, 0.5], [0, 0.2]),
      sole([-0.5, -0.3], [0, 0.2]),
      sole([-0.1, 0.1], [0.6, 0.9]),
      sole([-0.1, 0.1], [-0.9, -0.6]),
    ])
      for (const forward of [true, false])
        assert.equal(outside(DECK, clear, forward), 0);
  });

  test("never moves along an endless deck", () => {
    assert.equal(
      outside(
        { ...DECK, depth: Infinity },
        sole([-0.1, 0.1], [0.4, 0.7]),
        true,
      ),
      0,
    );
  });
});

describe("outside on a quarter-turned deck", () => {
  const { ROUNDING, TREAD } = StepPlantsFixture;
  /** A 0.2 m long sole straddling the deck's front edge at 0.25 m. */
  const sole: IAutoMovieVector3[] = [0.2, 0.4].map((z) =>
    AutoMovieCoreVector3.add(TREAD.origin, AutoMovieCoreQuaternion.rotateVector(TREAD.rotation, { x: 0, y: 0, z })),
  );
  const deck: ISurface = { ...TREAD, depth: 0.5 };

  test("clears an overlapping sole past the edge the step heads for", () => {
    assert.ok(Math.abs(outside(deck, sole, true) - (0.25 - 0.2)) <= ROUNDING);
    assert.ok(Math.abs(outside(deck, sole, false) - (-0.25 - 0.4)) <= ROUNDING);
  });

  test("leaves a clear sole and an unbounded deck alone", () => {
    assert.equal(outside({ ...deck, depth: 0.3 }, sole, true), 0);
    assert.equal(outside({ ...deck, depth: Infinity }, sole, true), 0);
  });
});
