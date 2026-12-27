import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { acceptStaged } from "../test/acceptStaged";
import { carryMotion } from "../test/carryMotion";

test("the first knot of a subnormal clock survives a reverse batch and a fresh read", () => {
  const base = carryMotion();
  const coordinate = base.bodies[0]!.coordinates[0]!;
  for (const h of [Number.MIN_VALUE, 1 / 16]) {
    // Four pieces of lengths 1, 2, 1 and 3 in units of h. Their successive
    // displacements are h, 4h, 3h and 12h. Rates still distinguish the pieces
    // when none of the displacements changes a rounded position.
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, h, 3 * h, 4 * h, 7 * h),
      coefficients: Float64Array.of(
        3, 1, 0, 0,
        3 + h, 2, 0, 0,
        3 + 5 * h, 3, 0, 0,
        3 + 8 * h, 4, 0, 0,
      ),
    };
    const curves = base.curves.slice();
    curves[coordinate] = curve;
    // Use the free body alone. The other bodies of carryMotion refer to
    // holds that are only active during the middle of that fixture.
    const motion = {
      ...base,
      curves,
      bodies: [base.bodies[0]!],
      orders: [{ interval: base.interval, bodies: Int32Array.of(0) }],
      relations: [],
      events: [],
      instants: [],
    };
    const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const rows = [
      [4, "right", 8, 4],
      [0, "right", 0, 1],
      [3, "left", 5, 2],
      [3, "right", 5, 3],
      [0, "right", 0, 1],
    ] as const;
    const requests = rows.map(([tick, side]) => ({ second: tick * h, side, rates: true }));
    const batch = reader.batch(requests);
    assert.equal(batch.length, rows.length);
    for (const [i, request] of requests.entries()) {
      const [, , distance, rate] = rows[i]!;
      const { second, side } = request;
      const state = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion, second, side }));
      for (const sample of [
        state.bodies[0]!.sample,
        reader.read(request).bodies[0]!,
        batch[i]!.bodies[0]!,
      ]) {
        assert.equal(sample.type, "present");
        assert.equal(sample.values[0], 3 + distance * h);
        assert.equal(sample.rates?.[0], rate);
      }
    }
  }
});
