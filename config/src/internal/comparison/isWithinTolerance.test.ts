import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "../../assertions/nclose.ts";
import { nrows } from "../../assertions/nrows.ts";
import { readEveryOrder } from "../../assertions/readEveryOrder.ts";
import { vclose } from "../../assertions/vclose.ts";
import { isWithinTolerance } from "./isWithinTolerance.ts";

describe("isWithinTolerance", (): void => {
  test("rejects vacuous reads and exposes stale answers and reused buffers", () => {
    assert.throws(() => readEveryOrder(() => () => 0, []), {
      name: "RangeError", message: "At least one question must exercise the prepared reader",
    });
    const queries = [2, 5, 7, 3];
    const answer = (q: number) => [q * q];
    const { kept, fresh } = readEveryOrder(() => answer, queries);
    for (const order of ["forward", "backward", "drawn", "ends"]) {
      assert.deepEqual(kept[order], [[[4], [4]], [[25], [25]], [[49], [49]], [[9], [9]]]);
      assert.deepEqual(kept[order], fresh[order]);
    }
    kept.forward![0]![0]![0] = -1;
    assert.deepEqual(kept.forward![0]![1], [4]);
    assert.deepEqual(fresh.forward![0]![0], [4]);
    for (const prepare of [
      () => {
        let first: number[] | undefined;
        return (q: number) => {
          first ??= answer(q);
          return first;
        };
      },
      () => {
        const buffer = [0];
        return (q: number) => { buffer[0] = q * q; return buffer; };
      },
    ]) {
      const faulty = readEveryOrder(prepare, queries);
      assert.notDeepEqual(faulty.kept, faulty.fresh);
    }
  });

  test("checks empty rows and the first sample outside the stated tolerance", () => {
    for (const rows of [[], [[]]]) {
      assert.equal(nrows(rows, rows, 0), true);
      for (const eps of [NaN, Infinity, -Infinity, -1])
        assert.equal(nrows(rows, rows, eps), false);
    }
    assert.equal(nrows([], [[]], 0), false);
    assert.equal(nrows([[1.25]], [[1]], 0.25), true);
    assert.equal(nrows([[1.25 + Number.EPSILON]], [[1]], 0.25), false);
  });

  test("compares finite scalars against finite non-negative tolerances", (): void => {
    assert.equal(isWithinTolerance(1, 1, 0), true);
    assert.equal(isWithinTolerance(1, 1.001, 0.002), true);
    assert.equal(isWithinTolerance(1, 1.003, 0.002), false);
    assert.equal(isWithinTolerance(Number.NaN, 1, 0.002), false);
    assert.equal(isWithinTolerance(Infinity, 0, 1e6), false);
  });

  test("rejects non-finite and negative tolerances across scalar, vector, and row checks", (): void => {
    for (const eps of [Infinity, -Infinity, Number.NaN, -1e-12, -1]) {
      assert.equal(isWithinTolerance(Infinity, 0, eps), false, String(eps));
      assert.equal(isWithinTolerance(1, 1, eps), false, String(eps));
      assert.equal(nclose(Infinity, 0, eps), false, String(eps));
      assert.equal(
        vclose({ x: Infinity, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, eps),
        false,
        String(eps),
      );
      assert.equal(nrows([[Infinity]], [[0]], eps), false, String(eps));
    }
  });
});
