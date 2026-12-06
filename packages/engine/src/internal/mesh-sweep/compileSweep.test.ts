import type { IAutoMovieSweep, IAutoMovieSweepFrame, IAutoMovieSweepSurface, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileSweep } from "./compileSweep";
import { SWEEP_GUIDE_STEP } from "./SWEEP_GUIDE_STEP";

const SQUARE: IAutoMovieSweep.IStation["section"] = {
  type: "polygon",
  points: [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
  ],
};

// A 2 m square section swept 2 m up the y axis.
function straight(stations: IAutoMovieSweep.IStation[] = [{ at: 0, section: SQUARE }]): IAutoMovieSweep {
  return {
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
    stations,
    correspondence: "parameter",
  };
}

function close(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number = 1e-12): boolean {
  return Math.abs(a.x - b.x) <= tolerance && Math.abs(a.y - b.y) <= tolerance && Math.abs(a.z - b.z) <= tolerance;
}

describe("compileSweep", (): void => {
  test("frames the spine and places the section around it", (): void => {
    const surface: IAutoMovieSweepSurface = compileSweep(straight());
    assert.equal(surface.loops, 1);
    assert.equal(surface.step, SWEEP_GUIDE_STEP);
    const start: IAutoMovieSweepFrame = surface.frame(0);
    const end: IAutoMovieSweepFrame = surface.frame(1);
    assert.ok(close(start.origin, { x: 0, y: 0, z: 0 }), JSON.stringify(start));
    assert.ok(close(end.origin, { x: 0, y: 2, z: 0 }), JSON.stringify(end));
    assert.ok(Math.abs(Math.abs(start.normal.y) - 1) <= 1e-12, JSON.stringify(start));
    assert.equal(surface.scale(0.5), 1);
    for (const u of [0, 0.25, 1])
      for (const v of [0, 0.125, 0.5, 0.8]) {
        const p: IAutoMovieVector3 = surface.point(u, v);
        const reach: number = Math.hypot(p.x, p.z);
        assert.ok(Math.abs(p.y - 2 * u) <= 1e-12, `${u} ${v} ${JSON.stringify(p)}`);
        assert.ok(reach >= 1 - 1e-12 && reach <= Math.SQRT2 + 1e-12, `${u} ${v} ${reach}`);
      }
  });

  test("a parameter sweep has no features or further loops", (): void => {
    const surface: IAutoMovieSweepSurface = compileSweep(straight());
    assert.throws(() => surface.feature(0, 0.5), /sweep has no feature 0/);
    assert.throws(() => surface.point(0.5, 0.5, 1), /sweep has no loop 1/);
  });

  test("refuses stations off, out of order or missing", (): void => {
    assert.throws(() => compileSweep(straight([])), /sweep needs at least one station/);
    assert.throws(() => compileSweep(straight([{ at: 1.5, section: SQUARE }])), /sweep station 0 must lie on the spine, at from 0 to 1/);
    assert.throws(
      () => compileSweep(straight([{ at: 0.5, section: SQUARE }, { at: 0.5, section: SQUARE }])),
      /sweep station 1 does not follow station 0/,
    );
  });

  test("refuses features on a parameter sweep", (): void => {
    const sweep: IAutoMovieSweep = {
      ...straight(),
      features: [{ points: [{ at: 0.5, angle: 0, offset: 0.01 }], width: 0.1 }],
    };
    assert.throws(() => compileSweep(sweep), /sweep guides and features need direction correspondence/);
  });
});
