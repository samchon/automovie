import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { planarTrianglesOverlap } from "./planarTrianglesOverlap";

type Triangle = number[][];
const BASE: Triangle = [[0, 0], [4, 0], [0, 4]];

/** The triangle turned about the origin and moved. */
function place(triangle: Triangle, angle: number, x: number, y: number): Triangle {
  const cosine: number = Math.cos(angle);
  const sine: number = Math.sin(angle);
  return triangle.map(([a, b]) => [
    x + a! * cosine - b! * sine,
    y + a! * sine + b! * cosine,
  ]);
}

describe("planarTrianglesOverlap", () => {
  const cases: [string, Triangle, boolean][] = [
    ["a copy", BASE, true],
    ["a copy listed the other way round", [BASE[0]!, BASE[2]!, BASE[1]!], true],
    ["one inside", [[0.5, 0.5], [1, 0.5], [0.5, 1]], true],
    ["one folded back over a shared edge", [[4, 0], [0, 4], [1, 1]], true],
    ["one across a corner", [[1, 1], [5, 1], [1, 5]], true],
    ["the neighbour over a shared edge", [[4, 0], [0, 4], [4, 4]], false],
    ["one that touches the middle of an edge", [[1, 0], [3, 0], [2, -2]], false],
    ["one at a corner", [[4, 0], [6, 0], [6, -2]], false],
    ["one apart", [[10, 10], [11, 10], [10, 11]], false],
    ["one without area", [[0.5, 0.5], [1, 1], [1.5, 1.5]], false],
    ["a long one behind the line of the shared edge", [[4, 0], [4.001, -0.001], [900, -896]], false],
    ["a thin one inside", [[0.5, 0.5], [1.5, 0.5], [1, 0.501]], true],
  ];
  for (const [name, other, expected] of cases)
    test(`${name} ${expected ? "overlaps" : "does not overlap"} wherever both lie`, () => {
      for (const [angle, x, y] of [[0, 0, 0], [0.7, 0, 0], [2.1, 1000.3, -77.7], [4, 0.1, 0.2]] as const) {
        const here: Triangle = place(BASE, angle, x, y);
        const there: Triangle = place(other, angle, x, y);
        assert.equal(planarTrianglesOverlap(here, there), expected, `${angle}`);
        assert.equal(planarTrianglesOverlap(there, here), expected, `${angle} swapped`);
      }
    });
});
