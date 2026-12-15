import { AutoMovieCoreMotionBound, type AutoMovieCorePhysicsGjkTypes } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmSweepBound } from "./prepareHumanArmSweepBound";

test("the first uncovered chord encloses the exact three-axis displacement", (): void => {
  // Both points are exact multiples of 2^-53 m. Widening only the
  // rounded length times the clock ratio misses this chord by a fraction
  // of one ulp. Compare the squares in integer units.
  const unit: number = 2 ** 53;
  const from: IAutoMovieVector3 = {
    x: 8883825127997374 / unit, y: 3398978829209716 / unit, z: 8319001983776934 / unit,
  };
  const to: IAutoMovieVector3 = {
    x: 2189598643447583 / unit, y: 2463167527753806 / unit, z: 7185583429864285 / unit,
  };
  const bound: ReturnType<typeof prepareHumanArmSweepBound> =
    prepareHumanArmSweepBound([0, 1.9664871513843536], [{ points: [from, to], radius: 0 }]);
  assert.ok(bound);
  const dx: bigint = BigInt(from.x * unit) - BigInt(to.x * unit);
  const dy: bigint = BigInt(from.y * unit) - BigInt(to.y * unit);
  const dz: bigint = BigInt(from.z * unit) - BigInt(to.z * unit);
  const travel: bigint = BigInt(bound(0) * unit);
  assert.ok(travel * travel >= dx * dx + dy * dy + dz * dz);
  const tiny: ReturnType<typeof prepareHumanArmSweepBound> =
    prepareHumanArmSweepBound([0, 1], [{
      points: [{ x: 0, y: 0, z: 0 }, { x: 2 ** -600, y: 0, z: 0 }], radius: 0,
    }]);
  assert.ok(tiny && tiny(0) >= 2 ** -600);
});

test("encloses the exact speed integral from every renewed clearance", (): void => {
  // Alternating fastest vertices in two solids. Each step moves exactly
  // one vertex by a dyadic length along one axis on an irregular clock.
  const along: number[] = [0, 0.03, 0.07, 0.5, 0.72, 0.91, 1];
  const lengths: number[] = [1 / 16, 1 / 32, 1 / 4, 1 / 128, 0, 1 / 2];
  function point(x: number): IAutoMovieVector3 {
    return { x, y: 0, z: 0 };
  }
  const solids: AutoMovieCorePhysicsGjkTypes.ISolid[] = [
    { points: [0, 1 / 16, 1 / 16, 1 / 16, 9 / 128, 9 / 128, 9 / 128].map(point), radius: 0 },
    {
      points: [[0, 0], [0, 0], [0, 1 / 32], [1 / 4, 1 / 32],
        [1 / 4, 1 / 32], [1 / 4, 1 / 32], [1 / 4, 17 / 32]].flat().map(point),
      radius: 1 / 64,
    },
  ];
  const exact: ReturnType<typeof AutoMovieCoreMotionBound.prepare> =
    AutoMovieCoreMotionBound.prepare(lengths.map((distance: number, i: number) => ({
      start: along[i]!, end: along[i + 1]!, speed: distance / (along[i + 1]! - along[i]!),
    })));
  assert.ok(exact.success);
  const reference: ReturnType<typeof exact.value.prepareWindow> =
    exact.value.prepareWindow(exact.value.interval);
  assert.ok(reference.success);
  const append: ReturnType<typeof prepareHumanArmSweepBound> = prepareHumanArmSweepBound(along, solids);
  assert.ok(append);
  for (let start: number = 0; start < lengths.length; ++start) {
    let travel: number | undefined;
    for (let step: number = start; step < lengths.length; ++step) {
      travel = append(step, travel);
      const expected: number = reference.value.travel(along[start]!, along[step + 1]!)!;
      assert.ok(travel >= expected);
      // Cover the widened norm and outward rounding on this seven-point clock.
      assert.ok(travel <= expected * (1 + 4 * lengths.length * Number.EPSILON));
    }
  }
  assert.equal(prepareHumanArmSweepBound([0, 0, ...along.slice(2)], solids), undefined);
});
