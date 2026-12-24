import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateOutline } from "./validateOutline";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

const run = (affordance: object, outline: IAutoMovieVector3[]): unknown[][] => {
  const out = sink();
  validateOutline(
    affordance as IAutoMovieAffordance,
    outline,
    "$o",
    out as unknown as IAutoMovieViolationAppendSink,
  );
  return out.items;
};

const xz = (points: [number, number][]): IAutoMovieVector3[] =>
  points.map(([x, z]) => ({ x, y: 0, z }));

// A 2 m wide, 1 m deep surface: x in [-1, 1], z in [-0.5, 0.5].
const table = { id: "top", kind: "surface", width: 2, depth: 1 };

describe("validateOutline", (): void => {
  test("admits a simple ring inside the rectangle, its corners included", (): void => {
    assert.deepEqual(run(table, xz([[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]])), []);
  });

  test("holds an outline to the sizes that the site states, whatever the site is for", (): void => {
    const ring = xz([[0, 0], [1.5, 0], [0, 0.75]]);
    const at = (host: object): unknown[] => run(host, ring).map(([, path]) => path);
    assert.deepEqual(at({ id: "seat", kind: "seat", width: 2, depth: 1 }), ["$o[1].x", "$o[2].z"]);
    assert.deepEqual(at({ id: "top", depth: 1 }), ["$o[2].z"]);
    assert.deepEqual(at({ id: "top", width: 2 }), ["$o[1].x"]);
    assert.deepEqual(at({ id: "top" }), []);
  });

  test("refuses fewer than three points", (): void => {
    const items = run(table, xz([[0, 0], [0.5, 0]]));
    assert.equal(items.length, 1);
    assert.deepEqual(items[0]!.slice(0, 2), ["type", "$o"]);
    assert.equal(items[0]![3], 2);
  });

  test("reports every axis outside the rectangle beyond its rounding", (): void => {
    const items = run(table, xz([[0, 0], [1 + 2 ** -50, 0], [1.5, 0.75]]));
    assert.deepEqual(
      items.map((item) => item.slice(0, 2)),
      [
        ["range", "$o[2].x"],
        ["range", "$o[2].z"],
      ],
    );
    assert.equal(items[0]![3], 1.5);
    assert.equal(items[1]![3], 0.75);
  });

  test("refuses a collinear ring with no area", (): void => {
    const items = run(table, xz([[-0.5, 0], [0, 0], [0.5, 0]]));
    assert.equal(items.length, 1);
    assert.match(String(items[0]![2]), /encloses no area/);
  });

  test("refuses a ring whose non-adjacent edges cross", (): void => {
    // Edges 0 (0,0)-(0.8,0.4) and 2 (0.8,0)-(0,0.2) cross; the lobes differ,
    // so the signed area is nonzero and the crossing check is reached.
    const items = run(table, xz([[0, 0], [0.8, 0.4], [0.8, 0], [0, 0.2]]));
    assert.equal(items.length, 1);
    assert.match(String(items[0]![2]), /edges 0 and 2 meet/);
  });
});
