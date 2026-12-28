import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { QUADRIC } from "./QUADRIC";
import { shareQuadric } from "./shareQuadric";

/** Direct per-recipient hole-fill reference matching pre-optimization behavior. */
function directShareHole(
  quadrics: Float64Array,
  from: number,
  ring: readonly number[],
): void {
  const d: number = ring.length;
  const fromOff: number = QUADRIC * from;
  for (let r: number = 0; r < d; ++r) {
    const toOff: number = QUADRIC * ring[r]!;
    for (let k: number = 0; k < QUADRIC; ++k)
      quadrics[toOff + k] = quadrics[toOff + k]! + quadrics[fromOff + k]! / d;
  }
}

describe("shareQuadric", () => {
  it("hoists source quadric reads and quotients across hole recipients with bit-exact parity and constant scaling", () => {
    const sourceValues: readonly number[] = [
      1.3,
      -2.7,
      0.11,
      3.141592653589793,
      1e-308,
      1e200,
      -0.0007,
      42.125,
      -1e-15,
      9.87654321,
      7.3,
    ];
    const readCounts: Record<number, number> = {};
    const directCounts: Record<number, number> = {};
    const scratch: Float64Array = new Float64Array(QUADRIC);

    for (const degree of [3, 5, 6, 7, 12] as const) {
      const ring: number[] = Array.from({ length: degree }, (_, i) => i + 1);
      const makeQuadrics = (): Float64Array => {
        const q: Float64Array = new Float64Array(QUADRIC * (degree + 1));
        for (let k: number = 0; k < QUADRIC; ++k) q[k] = sourceValues[k]!;
        for (let r: number = 0; r < degree; ++r) {
          const off: number = QUADRIC * (r + 1);
          for (let k: number = 0; k < QUADRIC; ++k)
            q[off + k] = (r + 1) * 0.25 + k * 0.03125;
        }
        return q;
      };

      const actualRaw: Float64Array = makeQuadrics();
      let actualSourceReads: number = 0;
      const trackedActual: Float64Array = new Proxy(actualRaw, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string") {
            const idx: number = Number(prop);
            if (Number.isInteger(idx) && idx >= 0 && idx < QUADRIC)
              ++actualSourceReads;
          }
          return Reflect.get(target, prop, receiver);
        },
      });
      shareQuadric(trackedActual, 0, -1, ring, degree, scratch);
      readCounts[degree] = actualSourceReads;

      const refRaw: Float64Array = makeQuadrics();
      let refSourceReads: number = 0;
      const trackedRef: Float64Array = new Proxy(refRaw, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string") {
            const idx: number = Number(prop);
            if (Number.isInteger(idx) && idx >= 0 && idx < QUADRIC)
              ++refSourceReads;
          }
          return Reflect.get(target, prop, receiver);
        },
      });
      directShareHole(trackedRef, 0, ring);
      directCounts[degree] = refSourceReads;

      // Exact bit-for-bit equality for every component of every recipient.
      for (let i: number = 0; i < actualRaw.length; ++i)
        assert.ok(
          Object.is(actualRaw[i], refRaw[i]),
          `d=${degree} index=${i}: ${actualRaw[i]} !== ${refRaw[i]}`,
        );

      // Hoisted implementation reads each source component at most once (<= 11),
      // while the restored per-recipient path reads 11 * degree (> 11).
      assert.ok(
        actualSourceReads <= QUADRIC,
        `d=${degree}: expected <= ${QUADRIC} source reads, got ${actualSourceReads}`,
      );
      assert.equal(refSourceReads, QUADRIC * degree);
      assert.ok(refSourceReads > QUADRIC);
    }

    // Scaling check from N = 6 to 2N = 12: hoisted source reads stay constant while direct doubles.
    assert.equal(readCounts[12], readCounts[6]);
    assert.equal(directCounts[12], 2 * directCounts[6]!);
  });

  it("merges direct collapses without scratch allocation and skips empty holes", () => {
    const raw: Float64Array = new Float64Array(QUADRIC * 2);
    for (let k: number = 0; k < QUADRIC; ++k) {
      raw[k] = k + 0.5;
      raw[QUADRIC + k] = (k + 1) * 2;
    }
    let sourceReads: number = 0;
    const tracked: Float64Array = new Proxy(raw, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string") {
          const idx: number = Number(prop);
          if (Number.isInteger(idx) && idx >= 0 && idx < QUADRIC) ++sourceReads;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const OrigF64 = globalThis.Float64Array;
    let allocs: number = 0;
    globalThis.Float64Array = new Proxy(OrigF64, {
      construct(target, args) {
        ++allocs;
        return Reflect.construct(target, args);
      },
    });
    try {
      // Direct collapse (to = 1, scratch = null) allocates nothing and sums bit-exactly.
      shareQuadric(tracked, 0, 1, [], 0, null);
      assert.equal(allocs, 0);
      assert.equal(sourceReads, QUADRIC);
      for (let k: number = 0; k < QUADRIC; ++k)
        assert.ok(Object.is(raw[QUADRIC + k], (k + 1) * 2 + (k + 0.5)));

      // Empty hole (to < 0, ringCount = 0) reads nothing and allocates nothing.
      const beforeReads: number = sourceReads;
      shareQuadric(tracked, 0, -1, [], 0, null);
      assert.equal(allocs, 0);
      assert.equal(sourceReads, beforeReads);
    } finally {
      globalThis.Float64Array = OrigF64;
    }
  });
});
