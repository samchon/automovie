import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { triangulateParameterCell64 } from "./triangulateParameterCell64";

describe("triangulateParameterCell64", () => {
  const uv: Record<string, readonly [number, number]> = {
    A: [0, 0],
    B: [1, 0],
    E: [1, 0.5],
    C: [1, 1],
    D: [0, 1],
    M: [0.5, 0.5],
  };
  const at = (name: string): readonly [number, number] => uv[name]!;
  const area = ([a, b, c]: [string, string, string]): number => {
    const [p, q, r] = [at(a), at(b), at(c)];
    return ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
  };

  test("fans a four-corner square into two counterclockwise triangles", () => {
    const triangles = triangulateParameterCell64(["A", "B", "C", "D"], at);
    assert.deepStrictEqual(triangles, [
      ["A", "B", "D"],
      ["B", "C", "D"],
    ]);
  });
  test("splits the rectangle edge at a side sample and keeps the area", () => {
    const triangles = triangulateParameterCell64(["A", "B", "E", "C", "D"], at);
    assert.deepStrictEqual(triangles, [
      ["A", "B", "D"],
      ["B", "E", "D"],
      ["E", "C", "D"],
    ]);
    assert.equal(triangles.every((t) => area(t) > 0), true);
    assert.equal(triangles.reduce((sum, t) => sum + area(t), 0), 1);
  });
  test("refuses a short, degenerate or interior perimeter", () => {
    assert.throws(
      () => triangulateParameterCell64(["A", "B", "C"], at),
      /rectangular parameter perimeter/,
    );
    assert.throws(
      () => triangulateParameterCell64(["A", "B", "M", "C", "D"], at),
      /rectangular parameter perimeter/,
    );
  });
  test("refuses a clockwise perimeter", () => {
    assert.throws(
      () => triangulateParameterCell64(["A", "D", "C", "B"], at),
      /Counterclockwise monotone/,
    );
  });

  test("reads each coordinate pair once while partitioning sides in a single pass (NM6)", () => {
    const boundary: [number, number][] = [];
    for (let i: number = 0; i <= 10; ++i) boundary.push([i / 10, 0]);
    for (let i: number = 1; i <= 10; ++i) boundary.push([1, i / 10]);
    for (let i: number = 9; i >= 0; --i) boundary.push([i / 10, 1]);
    for (let i: number = 9; i >= 1; --i) boundary.push([0, i / 10]);
    let coordReads: number = 0;
    const triangles = triangulateParameterCell64(boundary, (pt) =>
      new Proxy(pt, {
        get(target, prop, receiver) {
          if (prop === "0" || prop === "1") coordReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      }),
    );
    assert.equal(triangles.length, boundary.length - 2);
    assert.ok(
      coordReads <= 2 * boundary.length,
      `expected <= ${2 * boundary.length} uv element reads, got ${coordReads}`,
    );
  });
});
