import type { IAutoMovieImplicitRegion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { TEST_CAPSULE_HALF, buildTestCapsules } from "../test/implicit-surface/buildTestCapsules";
import { compactField } from "./compactField";
import { countImplicitSamples } from "./countImplicitSamples";
import { evaluateHermiteField } from "./evaluateHermiteField";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { prepareImplicitGrid } from "./prepareImplicitGrid";

describe("prepareImplicitGrid", (): void => {
  test("every node matches the field after the source is edited", (): void => {
    const source: IAutoMovieImplicitRegion = {
      centres: [1, -2, 3],
      alphas: new Float64Array([0.001]),
      betas: [-0.01, 0.005, 0.003],
      bounds: [-15, -15, -15, 16, 16, 16],
      radius: 10,
    };
    const read = prepareImplicitGrid(source, 0.05);
    const field: IAutoMovieImplicitRegion = structuredClone(source);
    source.centres.fill(10);
    source.alphas.fill(0);
    source.betas.fill(0);
    source.bounds.fill(0, 0, 3);
    source.radius = 1;
    const [actual, normal, slope]: Float64Array[] = [new Float64Array(3), new Float64Array(3), new Float64Array(1)];
    const counts: readonly number[] = countImplicitSamples(field, 0.05);
    // A node is stored in single precision. Its own coordinate is off by a few units of the last of 52 binary places,
    // over which no channel changes by a billionth.
    const same = (one: number, other: number): boolean => Math.abs(one - other) <= 2 ** -24 * Math.abs(other) + 1e-9;
    const place = (axis: number, i: number): number => -15 + 31 * i / (counts[axis]! - 1);
    for (let k: number = 0; k < counts[2]!; ++k)
      for (let j: number = 0; j < counts[1]!; ++j)
        for (let i: number = 0; i < counts[0]!; ++i) {
          const [x, y, z] = [place(0, i), place(1, j), place(2, k)];
          const expected: number = compactField(evaluateHermiteField(field, x, y, z, normal!), field.radius, slope!);
          assert.ok(same(read(x, y, z, actual), expected));
          for (let axis: number = 0; axis < 3; ++axis)
            assert.ok(same(actual![axis]!, normal![axis]! * slope![0]!));
        }
    assert.equal(read(16.01, 0, 0, actual), 0);
    assert.deepEqual([...actual!], [0, 0, 0]);
    assert.equal(prepareImplicitGrid(source, 0.05)(0, 0, 0), 0.5);
    assert.notEqual(read(0, 0, 0), 0.5);
  });

  test("the surface of a fitted field stays within the deviation that sets its samples", (): void => {
    const { positions, normals, count } = buildTestCapsules(1);
    const field: IAutoMovieImplicitRegion = fitImplicitRegion(
      positions, normals, Array.from({ length: count }, (_, v) => v),
      [-TEST_CAPSULE_HALF, 0, 0, TEST_CAPSULE_HALF, 0, 0], [true, true], 60,
    )!;
    for (const deviation of [4 * DRAWN_DEVIATION, DRAWN_DEVIATION]) {
      const read = prepareImplicitGrid(field, deviation);
      const [normal, slope]: Float64Array[] = [new Float64Array(3), new Float64Array(1)];
      const { bounds, radius } = field;
      let seen: number = 0;
      // Places that no count of samples shares, in the shell where the surface can lie.
      for (let n: number = 0; n < 20_000; ++n) {
        const [x, y, z] = [0.7548776662, 0.5698402909, 0.4301597090].map((step, a) =>
          bounds[a]! + (n * step % 1) * (bounds[a + 3]! - bounds[a]!)) as [number, number, number];
        const distance: number = evaluateHermiteField(field, x, y, z, normal!);
        if (Math.abs(distance) > deviation) continue;
        ++seen;
        const off: number = read(x, y, z) - compactField(distance, radius, slope!);
        assert.ok(Math.abs(off) <= deviation * 15 / (16 * radius), `${off} at ${x}, ${y}, ${z}`);
      }
      assert.ok(seen > 0);
    }
  });

  test("a quarter of the deviation asks for twice the cells", (): void => {
    const field: IAutoMovieImplicitRegion = {
      centres: [0, 0, 0], alphas: [0], betas: [0, 0, 0], radius: 1, bounds: [0, 0, 0, 1, 2, 4],
    };
    // Only the compact map bends: 8 d = e^2 8 / sqrt(27).
    const width: number = 27 ** (1 / 4) * 0.01;
    assert.deepEqual(countImplicitSamples(field, 1e-4), [1, 2, 4].map((size) => 1 + Math.ceil(size / width)));
    assert.deepEqual(countImplicitSamples(field, 1e-4 / 4), [1, 2, 4].map((size) => 1 + Math.ceil(2 * size / width)));
  });
});
