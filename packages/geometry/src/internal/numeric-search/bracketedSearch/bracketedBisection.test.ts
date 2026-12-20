import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { bracketedBisection } from "./bracketedBisection";

describe("bracketedBisection", () => {
  test("reads ceil(log2(width / tolerance)) interior points and none in a bracket already narrow", () => {
    const visited: number[] = [];
    const found: number = bracketedBisection((x: number): boolean => (visited.push(x), x * x < 2), 0, 2, 1e-12);
    assert.ok(found >= Math.SQRT2 && found - Math.SQRT2 <= 1e-12);
    assert.equal(visited.length, Math.ceil(Math.log2(2 / 1e-12)));
    const reverse: number = bracketedBisection((x: number): boolean => x * x < 2, 0, -2, 1e-12);
    assert.ok(reverse <= -Math.SQRT2 && -Math.SQRT2 - reverse <= 1e-12);
    const high: number = 1 + 1e-10;
    assert.equal(bracketedBisection(() => assert.fail("read an endpoint"), 1, high, 1e-9), high);
  });

  test("closes onto the boundary of x² < 2 from either named end", () => {
    const holds = (x: number): boolean => x * x < 2;
    const upper: number = bracketedBisection(holds, 0, 2, 1e-12);
    const lower: number = bracketedBisection(holds, 0, 2, 1e-12, "lower");
    assert.ok(upper * upper >= 2 && upper - Math.SQRT2 <= 1e-12, `${upper}`);
    assert.ok(lower * lower < 2 && Math.SQRT2 - lower <= 1e-12, `${lower}`);
  });

  test("returns the middle of the final bracket", () => {
    // Boundary 0.3 in [0, 1]: two halvings leave [0.25, 0.5].
    const holds = (x: number): boolean => x < 0.3;
    assert.equal(bracketedBisection(holds, 0, 1, 0.25, "lower"), 0.25);
    assert.equal(bracketedBisection(holds, 0, 1, 0.25, "upper"), 0.5);
    assert.equal(bracketedBisection(holds, 0, 1, 0.25, "middle"), 0.375);
  });

  test("halves exactly n times at the first width times 2 ** (0.5 - n)", () => {
    for (const [low, high] of [[0.1, 0.7], [1 / 3, 0.9], [2.7, 3.1]] as const)
      for (const n of [1, 20, 40]) {
        let reads: number = 0;
        const boundary: number = low + (high - low) * 0.377;
        bracketedBisection((x: number): boolean => (++reads, x < boundary), low, high, (high - low) * 2 ** (0.5 - n));
        assert.equal(reads, n);
      }
  });

  test("accepts a low end above the high end", () => {
    // The condition holds at 3 and fails at 0; its boundary is 1.
    const found: number = bracketedBisection((x: number): boolean => x > 1, 3, 0, 1e-9);
    assert.ok(found <= 1 && 1 - found <= 1e-9, `${found}`);
  });

  test("stops at two adjacent doubles under a tolerance below their spacing", () => {
    const holds = (x: number): boolean => x < 1;
    assert.equal(bracketedBisection(holds, 0, 2, 1e-300), 1);
    assert.equal(bracketedBisection(holds, 0, 2, 1e-300, "lower"), 1 - Number.EPSILON / 2);
  });

  test("keeps the midpoint finite between ends that overflow their sum", () => {
    const found: number = bracketedBisection(
      (x: number): boolean => x < 0,
      -Number.MAX_VALUE,
      Number.MAX_VALUE,
      1,
    );
    assert.ok(found >= 0 && found <= 1, `${found}`);
  });

  test("never reads the ends and refuses a nonpositive tolerance", () => {
    const read: number[] = [];
    bracketedBisection((x: number): boolean => (read.push(x), x < 0.3), 0, 1, 0.1);
    assert.ok(read.every((x: number): boolean => x > 0 && x < 1));
    assert.throws(() => bracketedBisection(() => true, 0, 1, 0));
  });
});
