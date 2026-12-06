import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
});
