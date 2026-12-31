import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGuideStep } from "./IGuideStep";
import { measureGuideSeparation } from "./measureGuideSeparation";

describe("measureGuideSeparation", (): void => {
  test("preserves radial separation under large shared axial offset and solves one turn in a single pose", (): void => {
    const zOffset: number = 1_073_741_824; // 2^30 m shared axial offset along Z
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const from: IAutoMovieVector3 = { x: 1, y: 0, z: zOffset };
    const to: IAutoMovieVector3 = { x: 1, y: 0, z: zOffset };
    const step: IGuideStep = {
      turns: true,
      origin,
      axis,
      range: [-180, 180],
    };

    // At 180 degrees `to` swings to (-1, 0, zOffset), exact separation 2 m from `from`.
    const single = measureGuideSeparation([step], from, to, 1);
    assert.ok(single.settled);
    assert.equal(single.poses, 1);
    assert.ok(Math.abs(single.greatest - 2) <= 1e-12, `expected 2, got ${single.greatest}`);
    assert.ok(single.bound >= single.greatest);

    // Positive control: a restricted turn [-60, 60] reaches 2 * sin(30 deg) = 1 m.
    const limited = measureGuideSeparation(
      [{ ...step, range: [-60, 60] }],
      from,
      to,
      0.5,
    );
    assert.ok(limited.settled);
    assert.equal(limited.poses, 1);
    assert.ok(Math.abs(limited.greatest - 1) <= 1e-12, `expected 1, got ${limited.greatest}`);

    // Two-step chain under the same 2^30 axial offset still discovers the 2 m witness.
    const twoSteps: readonly IGuideStep[] = [
      { turns: true, origin, axis, range: [-90, 90] },
      { turns: true, origin, axis, range: [-90, 90] },
    ];
    const chained = measureGuideSeparation(twoSteps, from, to, 1);
    assert.ok(chained.settled);
    assert.ok(Math.abs(chained.greatest - 2) <= 1e-5, `expected ~2, got ${chained.greatest}`);
    assert.ok(chained.bound >= chained.greatest);

    // Extreme axial coordinate 1e308 must not overflow (1 - cos) * (k · arm) into 0 * Infinity = NaN.
    const hugeZ: IAutoMovieVector3 = { x: 1, y: 0, z: 1e308 };
    const extreme = measureGuideSeparation([step], hugeZ, hugeZ, 1);
    assert.ok(extreme.settled);
    assert.equal(extreme.poses, 1);
    assert.ok(Math.abs(extreme.greatest - 2) <= 1e-12, `expected 2 at z=1e308, got ${extreme.greatest}`);
    assert.ok(extreme.bound >= extreme.greatest);

    // 180-degree Z turn on (1e308, 0, 0) to (1, 0, 0) must not overflow (1 - cos) * (-1e308) = -2e308.
    const hugeRadial = measureGuideSeparation([step], { x: 1e308, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 1);
    assert.ok(hugeRadial.settled);
    assert.ok(hugeRadial.greatest < Infinity && Math.abs(hugeRadial.greatest - 1e308) <= 1e-12 * 1e308, `got ${hugeRadial.greatest}`);
  });

  test("a guide of a millimetre past its gap is told within 0.5 %, with the same poses at every smaller size", (): void => {
    // Two arms of length `size` turn by up to 60 degrees at the origin and at the first end.
    // The squared distance to the stretched end is (6 + 2 cos b - 4 cos a - 4 cos(a + b)) size²,
    // which is greatest at both ends of the travel, where it is 7 size².
    const guide = (size: number, gap: number) => {
      const end: IAutoMovieVector3 = { x: 2 * size, y: 0, z: 0 };
      const turn = (x: number): IGuideStep => ({
        turns: true,
        origin: { x, y: 0, z: 0 },
        axis: { x: 0, y: 0, z: 1 },
        range: [-60, 60],
      });
      return measureGuideSeparation([turn(0), turn(size)], end, end, gap * size);
    };
    const size: number = 2 ** -11;
    const small = guide(size, 2);
    const true7: number = Math.sqrt(7);
    assert.ok(small.settled);
    assert.ok(small.poses > 1);
    assert.ok(small.greatest <= true7 * size * (1 + 1e-12) && small.bound >= true7 * size * (1 - 1e-12));
    assert.ok(small.bound - small.greatest <= 0.005 * small.greatest, `${small.greatest} to ${small.bound}`);

    // Sizes that differ by a power of two take the same steps, bit for bit.
    for (const smaller of [2 ** -12, 2 ** -16, 2 ** -40]) {
      const other = guide(smaller, 2);
      assert.equal(other.poses, small.poses);
      assert.equal(other.greatest / smaller, small.greatest / size);
      assert.equal(other.bound / smaller, small.bound / size);
    }

    // The gap alone decides, however small the guide is.
    for (const at of [1, size, 2 ** -40]) {
      const [within, past] = [guide(at, true7 * 1.001), guide(at, true7 * 0.999)];
      assert.ok(within.settled && within.greatest <= true7 * 1.001 * at && within.bound <= true7 * 1.001 * at);
      assert.ok(past.settled && past.greatest > true7 * 0.999 * at);
    }
  });
});
