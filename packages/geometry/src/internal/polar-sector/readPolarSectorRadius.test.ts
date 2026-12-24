import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { readPolarSectorRadius } from "./readPolarSectorRadius";
import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";

describe("readPolarSectorRadius", () => {
  const angles: number[] = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
  const guides: IAutoMoviePolarSector.IGuide[] = angles.map((angle, i) => ({
    angle,
    value: [2, 1, 1.5, 1][i]!,
    slope: [0.3, -0.2, 0, 0.1][i]!,
    curvature: [-1, 0.5, 0, 2][i]!,
  }));
  const fullness: number[] = [0.1, 0, -0.2, 0.05];
  const jet = (phi: number): IAutoMoviePolarSector.Jet =>
    readPolarSectorRadius(guides, fullness, phi);
  function near(a: readonly number[], b: readonly number[], e: number): boolean {
    return a.every((x, i) => Math.abs(x - b[i]!) <= e);
  }

  it("holds each guide's jet at its angle, a turn later and just below it", () => {
    for (const [i, g] of guides.entries()) {
      const own: number[] = [g.value, g.slope, g.curvature];
      assert.ok(near(jet(g.angle), own, 1e-12), `guide ${i}`);
      assert.ok(near(jet(g.angle + 2 * Math.PI), own, 1e-12), `turn ${i}`);
      assert.ok(near(jet(g.angle - 1e-9), own, 1e-6), `below ${i}`);
    }
  });

  it("returns derivatives that match central differences of its own radius", () => {
    const h: number = 1e-5;
    for (const phi of [0.4, 2.1, 3.9, 5.5]) {
      const [, d1, d2] = jet(phi);
      assert.ok(Math.abs((jet(phi + h)[0] - jet(phi - h)[0]) / (2 * h) - d1) <= 1e-6);
      assert.ok(Math.abs((jet(phi + h)[1] - jet(phi - h)[1]) / (2 * h) - d2) <= 1e-6);
    }
  });

  it("reads a circle from equal flat guides and the closing sector at a negative angle", () => {
    const round: IAutoMoviePolarSector.IGuide[] = angles.map((angle) => ({
      angle,
      value: 1,
      slope: 0,
      curvature: 0,
    }));
    for (const phi of [0.3, 1.9, 4.4])
      assert.ok(near(readPolarSectorRadius(round, [0, 0, 0, 0], phi), [1, 0, 0], 1e-12));
    assert.ok(
      Math.abs(readPolarSectorRadius(round, [0, 0, 0, 0.5], -Math.PI / 4)[0] - 1.5) <=
        16 * Number.EPSILON,
    );
  });

  it("refuses one guide, a fullness count mismatch and guides that do not increase", () => {
    assert.throws(() => readPolarSectorRadius(guides.slice(0, 1), [0], 0), /needs two guides/);
    assert.throws(() => readPolarSectorRadius(guides, [0], 0), /needs two guides/);
    assert.throws(
      () =>
        readPolarSectorRadius(
          [guides[0]!, { ...guides[1]!, angle: guides[0]!.angle }],
          [0, 0],
          1,
        ),
      /must increase within one turn/,
    );
  });
});
