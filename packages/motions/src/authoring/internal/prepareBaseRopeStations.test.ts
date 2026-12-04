import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { prepareBaseRopeStations } from "../../internal/jump-rope/prepareBaseRopeStations";

test(
  "lays out rope stations using the planted support and authored step",
  () => {
    type IMoves = ReturnType<typeof prepareBaseRopeStations>;
    const cases: readonly (readonly [rise: number, expected: IMoves])[] = [
      [0, []],
      [
        0.125,
        [
          { side: "right", height: 2.125 },
          { side: "left", height: 1.875 },
        ],
      ],
      [0.25, [{ side: "left", height: 2.25 }]],
      [
        0.375,
        [
          { side: "left", height: 2.25 },
          { side: "left", height: 2.375 },
          { side: "right", height: 2.125 },
        ],
      ],
      [
        -0.375,
        [
          { side: "right", height: 1.5 },
          { side: "right", height: 1.375 },
          { side: "left", height: 1.625 },
        ],
      ],
    ];
    const stride = 0.25;
    const upper = 2;
    const lower = 1.75;
    const tolerance = 1e-12;
    for (const [rise, expected] of cases) {
      const moves: IMoves = prepareBaseRopeStations(upper, stride, rise);
      assert.deepEqual(
        moves.map(({ side }) => side),
        expected.map(({ side }) => side),
      );
      const held = { left: lower, right: upper };
      for (const [i, { side, height }] of moves.entries()) {
        assert.ok(nclose(height, expected[i]!.height, tolerance));
        assert.ok(height >= lower + Math.min(rise, 0) - tolerance);
        assert.ok(height <= upper + Math.max(rise, 0) + tolerance);
        assert.ok(Math.sign(rise) * (height - held[side]) > 0);
        held[side] = height;
      }
      assert.ok(nclose(Math.min(held.left, held.right), lower + rise, tolerance));
      assert.ok(nclose(Math.max(held.left, held.right), upper + rise, tolerance));
    }

    // The last partial rise ends exactly at the anchor, not at a full stride
    // past it. Check a decimal case without relying on exact binary fractions.
    const anchor = 2.42;
    const near = prepareBaseRopeStations(upper, 0.17, anchor - upper);
    assert.ok(near.every(({ height }) => height <= anchor));
    assert.ok(
      nclose(Math.max(...near.map(({ height }) => height)), anchor, tolerance),
    );
  },
);
