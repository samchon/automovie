import type { IAutoMovieImplicitRegion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundImplicitBend } from "./boundImplicitBend";
import { compactField } from "./compactField";
import { evaluateHermiteField } from "./evaluateHermiteField";

const box = { radius: 1, bounds: [-1, -1, -1, 1, 1, 1] };

test("the bend bound is no less than any second difference of the field in its box", (): void => {
  const fields: Record<string, IAutoMovieImplicitRegion> = {
    "a centre in the box": { ...box, centres: [0.1, 0, 0.2], alphas: [0.5], betas: [0.3, -0.2, 0.1] },
    "centres far beyond the box that nearly cancel": {
      ...box, centres: [10, 0, 0, -10, 1, 0], alphas: [0.001, -0.001], betas: [0, 0.002, 0.001, 0.001, 0, -0.002],
    },
    "two centres at one place": {
      ...box, centres: [0.1, 0, 0.2, 0.1, 0, 0.2], alphas: [2, -1.5], betas: [0.3, -0.2, 0.1, -0.3, 0.1, 0.4],
    },
  };
  const step: number = 1 / 256;
  const slope: Float64Array = new Float64Array(3);
  for (const [name, field] of Object.entries(fields)) {
    const read = (place: readonly number[]): number =>
      compactField(evaluateHermiteField(field, place[0]!, place[1]!, place[2]!, slope), field.radius, slope);
    const bend: number = boundImplicitBend(field, 1e-3, 1e-6);
    assert.ok(bend < Infinity, name);
    let most: number = 0;
    // A second difference is a mean of the second derivative between its ends, which lie in the box.
    for (let n: number = 0; n < 16 ** 3; ++n) {
      const place: number[] = [n % 16, Math.floor(n / 16) % 16, Math.floor(n / 256)].map((one) => (one - 7.5) / 8);
      let sum: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const [ahead, behind]: number[][] = [step, -step].map((by) =>
          place.map((one, at) => at === axis ? one + by : one));
        sum += Math.abs(read(ahead!) - 2 * read(place) + read(behind!)) / step ** 2;
      }
      most = Math.max(most, sum);
    }
    // The bound counts in units of the slope on the surface. The differences round by less than 1e-9.
    const slopeAtSurface: number = 15 / 16;
    assert.ok(most > 0.01, `${name}: the field bends by ${most}`);
    assert.ok(bend * slopeAtSurface >= most - 1e-9, `${name}: ${bend * slopeAtSurface} against ${most}`);
  }
});

test("a field without a bend has the least bound that was asked for", (): void => {
  const flat: IAutoMovieImplicitRegion = { ...box, centres: [0, 0, 0], alphas: [0], betas: [0, 0, 0] };
  assert.equal(boundImplicitBend(flat, 1e-3, 0.25), 0.25);
});
