import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamKnot } from "./humanSeamKnot";
import { humanSeamKnotAssemble } from "./humanSeamKnotAssemble";

describe("humanSeamKnotAssemble", () => {
  // The unit circle in phase: its point, first and second derivatives.
  const circle: IAutoMovieHumanSeamKnot.ISector = {
    name: "circle",
    jet: (t: number): IAutoMovieHumanSeamKnot.Jet => [
      [Math.cos(t), Math.sin(t)],
      [-Math.sin(t), Math.cos(t)],
      [-Math.cos(t), -Math.sin(t)],
    ],
  };
  // A guide copying the circle's own arc-length jet at phase 0, at unit speed.
  const guide: IAutoMovieHumanSeamKnot.IGuide = {
    knot: 0,
    jet: { point: [1, 0], tangent: [0, 1], curvature: [-1, 0] },
    speed: 1,
  };

  test("carries the guide's jet at its knot and the sector's points elsewhere", () => {
    const count: number = 12;
    const h: number = (2 * Math.PI) / count;
    const controls: number[] = humanSeamKnotAssemble(count, [guide], [circle]);
    assert.equal(controls.length, 2 * count);
    const at = (k: number): number[] => [controls[(k + count) % count]!, controls[count + ((k + count) % count)]!];
    const [p, d1, d2] = humanSeamKnot(at(-1), at(0), at(1), h);
    for (const [read, expected] of [
      [p, [1, 0]],
      [d1, [0, 1]],
      [d2, [-1, 0]],
    ] as const)
      for (let c: number = 0; c < 2; c++) assert.ok(Math.abs(read[c]! - expected[c]!) < 1e-12);
    // The sector's own controls sit h^2 / 6 of the curvature outside the circle: radius 1 + h^2 / 6.
    for (let k: number = 2; k <= count - 2; k++) {
      const t: number = (2 * Math.PI * k) / count;
      assert.ok(Math.abs(at(k)[0]! - (1 + (h * h) / 6) * Math.cos(t)) < 1e-12);
      assert.ok(Math.abs(at(k)[1]! - (1 + (h * h) / 6) * Math.sin(t)) < 1e-12);
    }
  });

  test("refuses a missing guide, unmatched sectors, a knot off the ring, disorder and short sectors", () => {
    assert.throws(() => humanSeamKnotAssemble(12, [], []), /one sector after every guide/);
    assert.throws(() => humanSeamKnotAssemble(12, [guide], [circle, circle]), /one sector after every guide/);
    assert.throws(() => humanSeamKnotAssemble(12, [{ ...guide, knot: 12 }], [circle]), /not a knot of 12/);
    assert.throws(
      () => humanSeamKnotAssemble(12, [{ ...guide, knot: 6 }, { ...guide, knot: 1 }], [circle, circle]),
      /ordered by knot/,
    );
    assert.throws(
      () => humanSeamKnotAssemble(12, [guide, { ...guide, knot: 3 }], [circle, circle]),
      /Sector circle has 3 spans; a sector needs four/,
    );
  });
});
