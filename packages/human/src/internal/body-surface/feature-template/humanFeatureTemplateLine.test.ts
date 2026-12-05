import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IHumanFeatureTemplateLine } from "./IHumanFeatureTemplateLine";
import { humanFeatureTemplateLine } from "./humanFeatureTemplateLine";

describe("humanFeatureTemplateLine", () => {
  test("is the chord line itself through collinear landmarks", () => {
    // A natural spline reproduces linear data, so x(u) = u on chord knots 0, 1, 4.
    const line: IHumanFeatureTemplateLine = humanFeatureTemplateLine([
      [0, 0, 0],
      [1, 0, 0],
      [4, 0, 0],
    ]);
    assert.deepEqual(line.knots, [0, 1, 4]);
    assert.equal(line.end, 4);
    assert.ok(Math.abs(line.length - 4) < 1e-14);
    for (const u of [0, 0.5, 2.25, 4]) {
      assert.ok(Math.abs(line.point(u)[0] - u) < 1e-14);
      assert.ok(Math.abs(line.arc(u) - u) < 1e-14);
      assert.ok(Math.abs(line.tangent(u)[0] - 1) < 1e-14);
    }
    assert.ok(Math.abs(line.nearest([2.5, 3, -1]) - 2.5) < 1e-12);
    // Beyond an end the nearest parameter clamps to it.
    assert.equal(line.nearest([9, 0, 0]), 4);
    assert.equal(line.nearest([-3, 1, 0]), 0);
  });

  test("inverts its arc length and finds the foot of a perpendicular on a curved line", () => {
    const through: AutoMovieVector3Tuple[] = [
      [-3, 0, 0],
      [0, 1, 0],
      [3, 0, 0],
      [5, -2, 1],
    ];
    const line: IHumanFeatureTemplateLine = humanFeatureTemplateLine(through);
    // The arc is at least the chord polygon and grows with the parameter.
    const chords: number = line.knots.at(-1)!;
    assert.ok(line.length >= chords - 1e-12);
    let previous: number = -1;
    for (let i: number = 0; i <= 16; ++i) {
      const u: number = (line.end * i) / 16;
      const s: number = line.arc(u);
      assert.ok(s > previous);
      previous = s;
      assert.ok(Math.abs(line.at(s) - u) < 1e-10 * line.end);
    }
    for (const [index, point] of through.entries())
      assert.deepEqual(
        line.point(line.knots[index]!).map((x: number, c: number): boolean => Math.abs(x - point[c]!) < 1e-12),
        [true, true, true],
      );
    // The nearest point's offset is perpendicular to the tangent there.
    const p: AutoMovieVector3Tuple = [0.5, 2, 0.3];
    const u: number = line.nearest(p);
    const q: AutoMovieVector3Tuple = line.point(u);
    const t: AutoMovieVector3Tuple = line.tangent(u);
    const dot: number = (q[0] - p[0]) * t[0] + (q[1] - p[1]) * t[1] + (q[2] - p[2]) * t[2];
    assert.ok(Math.abs(dot) < 1e-9);
  });

  test("refuses fewer than three landmarks and coincident neighbours", () => {
    assert.throws(
      () =>
        humanFeatureTemplateLine([
          [0, 0, 0],
          [1, 0, 0],
        ]),
      /three or more landmarks/,
    );
    assert.throws(
      () =>
        humanFeatureTemplateLine([
          [0, 0, 0],
          [1, 0, 0],
          [1, 0, 0],
        ]),
      /coincide/,
    );
  });
});
