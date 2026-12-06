import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { canonicalProductionFrameRate } from "./canonicalProductionFrameRate";
import { productionFrameBoundaryToGridTick } from "./productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "./resolveProductionFrameRate";

const NTSC: IAutoMovieProductionFrameRate = { numerator: 24_000, denominator: 1_001 };
const FILM: IAutoMovieProductionFrameRate = { numerator: 24, denominator: 1 };

describe("canonicalProductionFrameRate", (): void => {
  test("a scalar is a whole rate over one; a ratio reduces by its divisor", (): void => {
    assert.deepEqual(canonicalProductionFrameRate(24), { numerator: 24, denominator: 1 });
    assert.deepEqual(canonicalProductionFrameRate({ numerator: 48_000, denominator: 2_002 }), NTSC);
  });

  test("refuses a nonpositive scalar or term", (): void => {
    assert.throws((): unknown => canonicalProductionFrameRate(0), /positive integer/);
    assert.throws((): unknown => canonicalProductionFrameRate({ numerator: 24, denominator: 0 }), /positive integer terms/);
  });
});

describe("resolveProductionFrameRate", (): void => {
  test("an exact rate must equal its stated fps as a double", (): void => {
    assert.deepEqual(resolveProductionFrameRate({ fps: 24_000 / 1_001, frameRate: NTSC }), NTSC);
    assert.deepEqual(resolveProductionFrameRate({ fps: 25 }), { numerator: 25, denominator: 1 });
    assert.throws((): unknown => resolveProductionFrameRate({ fps: 23.976, frameRate: NTSC }), /does not equal/);
  });
});

describe("productionFrameBoundaryToGridTick", (): void => {
  test("rounds the exact ratio once: floor, ceiling and half-up nearest", (): void => {
    // Frame 1 at 24000/1001 on a 48 kHz clock is 2002 ticks exactly.
    const tick = (frame: number, rounding: "floor" | "ceiling" | "nearest", ticksPerSecond: number = 48_000) =>
      productionFrameBoundaryToGridTick({ frame, frameRate: NTSC, ticksPerSecond, rounding });
    assert.equal(tick(1, "nearest"), 2_002);
    // Frame 1 on a 1 kHz clock is 1001/24 = 41.708… ticks.
    assert.deepEqual([tick(1, "floor", 1_000), tick(1, "ceiling", 1_000), tick(1, "nearest", 1_000)], [41, 42, 42]);
    // Frame 12 at 24 fps on a 1 Hz clock is exactly half a tick: nearest rounds up.
    assert.equal(productionFrameBoundaryToGridTick({ frame: 12, frameRate: FILM, ticksPerSecond: 1, rounding: "nearest" }), 1);
  });

  test("refuses a negative frame, a nonpositive clock and an unsafe tick", (): void => {
    const base = { frameRate: FILM, rounding: "nearest" as const };
    assert.throws((): unknown => productionFrameBoundaryToGridTick({ ...base, frame: -1, ticksPerSecond: 1 }), /nonnegative/);
    assert.throws((): unknown => productionFrameBoundaryToGridTick({ ...base, frame: 1, ticksPerSecond: 0 }), /positive safe integer/);
    assert.throws(
      (): unknown => productionFrameBoundaryToGridTick({ ...base, frame: Number.MAX_SAFE_INTEGER, ticksPerSecond: 48_000 }),
      /exceeds the safe/,
    );
  });
});
