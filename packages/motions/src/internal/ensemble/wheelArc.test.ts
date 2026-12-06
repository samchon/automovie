import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { ARC } from "./manoeuvre-wheel/ARC";
import { wheelArc } from "./wheelArc";

const CENTRE: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
const bearing = (p: IAutoMovieVector3): number => Math.atan2(p.x - CENTRE.x, p.z - CENTRE.z);
const radius = (p: IAutoMovieVector3): number => Math.hypot(p.x - CENTRE.x, p.z - CENTRE.z);

describe("wheelArc", () => {
  test("starts and ends on the given points and keeps a constant radius on a circle", () => {
    const from: IAutoMovieVector3 = { x: 1, y: 0, z: 5 };
    const to: IAutoMovieVector3 = { x: 4, y: 0, z: 2 };
    const way: IAutoMovieVector3[] = wheelArc(CENTRE, from, to);
    assert.equal(way[0], from);
    assert.equal(way[way.length - 1], to);
    for (const p of way) assert.ok(nclose(radius(p), 3), `${p.x}, ${p.z}`);
  });

  test("places a point at most every ARC degrees, evenly, with the radius changing linearly", () => {
    const from: IAutoMovieVector3 = { x: 1, y: 0, z: 4 };
    const to: IAutoMovieVector3 = { x: 1 - 4, y: 0, z: 2 };
    const way: IAutoMovieVector3[] = wheelArc(CENTRE, from, to);
    const count: number = way.length - 1;
    assert.equal(count, Math.ceil(90 / ARC));
    for (let k: number = 0; k <= count; ++k) {
      assert.ok(nclose(radius(way[k]!), 2 + (2 * k) / count), `radius ${k}`);
      assert.ok(nclose(bearing(way[k]!), (-Math.PI / 2) * (k / count)), `bearing ${k}`);
    }
  });

  test("turns the shorter way across the bearing seam", () => {
    const at = (degrees: number): IAutoMovieVector3 => ({
      x: CENTRE.x + Math.sin((degrees * Math.PI) / 180),
      y: 0,
      z: CENTRE.z + Math.cos((degrees * Math.PI) / 180),
    });
    const way: IAutoMovieVector3[] = wheelArc(CENTRE, at(170), at(-170));
    for (const p of way.slice(1, -1)) assert.ok(Math.abs(bearing(p)) >= (170 * Math.PI) / 180 - 1e-9);
  });

  test("walks straight when either end stands on the pivot", () => {
    const off: IAutoMovieVector3 = { x: 3, y: 0, z: 2 };
    assert.deepEqual(wheelArc(CENTRE, CENTRE, off), [CENTRE, off]);
    assert.deepEqual(wheelArc(CENTRE, off, CENTRE), [off, CENTRE]);
  });
});
