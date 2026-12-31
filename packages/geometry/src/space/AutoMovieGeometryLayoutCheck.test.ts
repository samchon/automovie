import assert from "node:assert/strict";
import type { IAutoMovieLayoutCheck } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryLayoutCheck } from "./AutoMovieGeometryLayoutCheck";

describe("AutoMovieGeometryLayoutCheck", () => {
  test("a chair beside the unused end of a door's swing and a path walked at different times pass", () => {
    const result: IAutoMovieLayoutCheck.IResult = checked({
      items: [
        // The door opens through the quarter it uses while the actors pass.
        item("door", "opening", false, 2, 4, [0.1, 0, 0], [1, 2.1, 1]),
        // The chair stands inside the full arc, but on its unused side.
        item("chair", "furniture", false, 0, 20, [0.2, 0, -0.9], [0.6, 0.9, -0.5]),
        // Two actors walk one path, one after the other.
        item("ann", "actor", false, 3, 5, [2, 0, 0], [2.5, 1.8, 4]),
        item("ben", "actor", false, 6, 8, [2, 0, 0], [2.5, 1.8, 4]),
      ],
      allowances: [],
    });
    assert.deepEqual(result, {
      pass: true,
      blocks: [],
      // Sorted by start: the chair meets all three in time, the door meets
      // Ann; Ben starts after the door and Ann end, so two pairs are skipped.
      counts: { tested: 4, skipped: 2, frozen: 0, allowed: 0 },
    });
  });

  test("reports a lamp on a route while it is walked, and an allowed seat only outside its allowance", () => {
    const request: IAutoMovieLayoutCheck.IRequest = {
      items: [
        item("lamp", "furniture", false, 0, 20, [1, 0, 1], [1.3, 1.6, 1.3]),
        item("ann", "actor", false, 4, 6, [0.8, 0, 0], [1.4, 1.8, 3]),
        item("chair", "furniture", false, 0, 20, [3, 0, 0], [3.5, 0.9, 0.5]),
        item("ben", "actor", false, 10, 15, [3, 0, 0], [3.5, 1.3, 0.5]),
      ],
      // Ben sits in the chair, but only until 12 s.
      allowances: [{ a: "chair", b: "ben", start: 10, end: 12, reason: "Ben sits" }],
    };
    const result: IAutoMovieLayoutCheck.IResult = checked(request);
    assert.equal(result.pass, false);
    assert.deepEqual(result.blocks, [
      { a: "ann", b: "lamp", start: 4, end: 6, reason: "actor ann and furniture lamp occupy the same place from 4 s to 6 s" },
      { a: "ben", b: "chair", start: 12, end: 15, reason: "actor ben and furniture chair occupy the same place from 12 s to 15 s" },
    ]);
    // The full seat is allowed: the pair is counted as allowed, not blocked.
    const seated: IAutoMovieLayoutCheck.IResult = checked({
      ...request,
      allowances: [{ a: "ben", b: "chair", start: 10, end: 15, reason: "Ben sits" }],
    });
    assert.deepEqual(seated.blocks.map(({ a, b }) => [a, b]), [["ann", "lamp"]]);
    assert.equal(seated.counts.allowed, 1);
    // Any order of the items and allowances gives the same verdict.
    const reversed: IAutoMovieLayoutCheck.IResult = checked({
      items: request.items.slice().reverse(),
      allowances: request.allowances.slice().reverse(),
    });
    assert.deepEqual(reversed, result);
  });

  test("counts two frozen volumes that meet without reporting them, and splits a block around an allowance", () => {
    const result: IAutoMovieLayoutCheck.IResult = checked({
      items: [
        item("wall", "architecture", true, 0, 30, [0, 0, 0], [0.1, 3, 5]),
        item("table", "furniture", true, 0, 30, [0.1, 0, 1], [1.1, 0.75, 2]),
        item("camera", "camera", false, 0, 30, [0.5, 0.5, 1.5], [0.9, 1.2, 1.9]),
      ],
      // The camera may sit over the table only while it shoots the inserts.
      allowances: [
        { a: "camera", b: "table", start: 5, end: 10, reason: "insert" },
        { a: "table", b: "camera", start: 8, end: 20, reason: "insert" },
      ],
    });
    assert.deepEqual(result.blocks.map(({ a, b, start, end }) => [a, b, start, end]), [
      ["camera", "table", 0, 5],
      ["camera", "table", 20, 30],
    ]);
    assert.equal(result.counts.frozen, 1);
  });

  test("tells an allowance of an unknown item, of one item twice or out of order, and checks the rest", () => {
    const items: readonly IAutoMovieLayoutCheck.IItem[] = [
      item("a", "actor", false, 0, 1, [0, 0, 0], [1, 1, 1]),
      item("b", "actor", false, 0, 1, [0, 0, 0], [1, 1, 1]),
    ];
    const cases: readonly (readonly [IAutoMovieLayoutCheck.IAllowance, string, RegExp])[] = [
      [{ a: "a", b: "c", start: 0, end: 1, reason: "" }, "$input.allowances[0].b", /unknown "c"/],
      [{ a: "a", b: "a", start: 0, end: 1, reason: "" }, "$input.allowances[0].b", /twice/],
      [{ a: "a", b: "b", start: 1, end: 0, reason: "" }, "$input.allowances[0].end", /at 1 s or later/],
      [{ a: "a", b: "b", start: 2, end: 1, reason: "" }, "$input.allowances[0].end", /at 2 s or later/],
    ];
    for (const [allowance, path, message] of cases) {
      const result = AutoMovieGeometryLayoutCheck.check({ items, allowances: [allowance] });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => error.path), [path]);
      assert.match(result.errors[0]!.reason, message);
      assert.deepEqual(result.value.blocks.map(({ a, b }) => [a, b]), [["a", "b"]]);
    }
  });

  test("leaves out an item that cannot be joined and checks the others", () => {
    const result = AutoMovieGeometryLayoutCheck.check({
      items: [
        item("a", "actor", false, 0, 1, [0, 0, 0], [1, 1, 1]),
        item("late", "actor", false, 2, 1, [0, 0, 0], [1, 1, 1]),
        item("b", "actor", false, 0, 1, [0, 0, 0], [1, 1, 1]),
      ],
      allowances: [],
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.items[1].end"]);
    assert.deepEqual(result.value.blocks.map(({ a, b }) => [a, b]), [["a", "b"]]);
  });

  test("prunes non-coexisting pairs across N and 2N items, is permutation-invariant, and preserves edit/undo parity", () => {
    for (const n of [16, 32] as const) {
      const staggered: IAutoMovieLayoutCheck.IItem[] = Array.from({ length: n }, (_, i) =>
        item(`slot-${i}`, "actor", false, 2 * i, 2 * i + 1, [0, 0, 0], [1, 2, 1]),
      );
      const res = checked({ items: staggered, allowances: [] });
      assert.equal(res.pass, true);
      assert.equal(res.counts.tested, 0);
      assert.equal(res.counts.skipped, (n * (n - 1)) / 2);
      assert.deepEqual(checked({ items: [...staggered].reverse(), allowances: [] }), res);
    }
    const baseReq = (shiftX: number): IAutoMovieLayoutCheck.IRequest => ({
      items: [
        item("a", "actor", false, 0, 5, [shiftX, 0, 0], [shiftX + 1, 2, 1]),
        item("b", "furniture", false, 2, 6, [0, 0, 0], [1, 1, 1]),
      ],
      allowances: [{ a: "a", b: "b", start: 2, end: 3, reason: "brief pass" }],
    });
    const base = checked(baseReq(0));
    const edited = checked(baseReq(5));
    assert.equal(base.pass, false);
    assert.equal(edited.pass, true);
    assert.deepEqual(checked(baseReq(0)), base);
  });
});

/** The verdict on a layout without a fault. */
function checked(
  request: IAutoMovieLayoutCheck.IRequest,
): IAutoMovieLayoutCheck.IResult {
  const result = AutoMovieGeometryLayoutCheck.check(request);
  assert.ok(result.success);
  return result.value;
}

/** A volume over an interval. */
function item(
  id: string,
  role: string,
  frozen: boolean,
  start: number,
  end: number,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
): IAutoMovieLayoutCheck.IItem {
  return {
    id,
    role,
    frozen,
    start,
    end,
    bounds: { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } },
  };
}
