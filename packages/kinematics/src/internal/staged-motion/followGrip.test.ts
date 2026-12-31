import type { IAutoMovieRigLooseCord } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import type { ILooseSpan } from "./ILooseSpan";
import { followGrip } from "./followGrip";

const cord: IAutoMovieRigLooseCord = {
  type: "cord", id: "line", material: "hemp", damping: 0.1, closed: false,
  radius: 0.015, density: 0.2, stretch: 200, bend: 0.001, twist: 0.001,
  rest: Float64Array.of(0, 0, 0, 1, 0, 0, 1, 2, 0), fixed: [],
};
const span: ILooseSpan = {
  cells: null,
  block: {
    interval: { start: 0, end: 5 }, step: 5, link: -1, part: 0, points: 3,
    places: Float32Array.of(...cord.rest, ...cord.rest),
    speeds: new Float32Array(18), error: 0, depth: null,
  },
};

for (const sense of [1, -1]) {
  const slide = followGrip(cord, [span], lineCurve("scalar", 0, 5, sense > 0 ? [-1] : [4], sense > 0 ? [4] : [-1]));
  const sample = (distance: number, side: "left" | "right") => {
    const grip = slide(0, sense > 0 ? distance + 1 : 4 - distance, side);
    assert.ok(grip);
    const { site, rates } = grip;
    const sum = (shares: Float64Array) => [0, 1].map((axis) =>
      shares.reduce((value, share, index) => value + share * site.rest[3 * index + axis]!, 0),
    );
    return [sum(site.weights), sum(rates)];
  };
  const smaller = sense > 0 ? "left" : "right";
  const greater = sense > 0 ? "right" : "left";
  test(`a sliding grip follows each side of a bend at ${sense} m/s`, () => {
    assert.deepEqual(sample(1, smaller), [[1, 0], [sense, 0]]);
    assert.deepEqual(sample(1, greater), [[1, 0], [0, sense]]);
    assert.deepEqual(sample(2, greater), [[1, 1], [0, sense]]);
  });
  test(`a sliding grip stops outside either end at ${sense} m/s`, () => {
    assert.deepEqual(sample(0, smaller), [[0, 0], [0, 0]]);
    assert.deepEqual(sample(0, greater), [[0, 0], [sense, 0]]);
    assert.deepEqual(sample(3, smaller), [[1, 2], [0, sense]]);
    assert.deepEqual(sample(3, greater), [[1, 2], [0, 0]]);
  });
}
