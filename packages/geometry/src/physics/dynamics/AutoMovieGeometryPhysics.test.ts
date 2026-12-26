import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryPhysics } from "./AutoMovieGeometryPhysics";

test("encloses known separations through both admissions after misses and reversed seeds", () => {
  for (const scale of [1 / 64, 1, 128]) {
    for (const axis of ["x", "y", "z"] as const) {
      const point = (axial: number, across = 0): IAutoMovieVector3 => ({
        x: axis === "x" ? scale * axial : 0,
        y: axis === "y" ? scale * axial : scale * across,
        z: axis === "z" ? scale * axial : axis === "y" ? scale * across : 0,
      });
      const ball = { points: [point(0)], radius: scale };
      const bar = { points: [point(5, -3), point(5, 6)], radius: 2 * scale };
      const far = { points: [point(5)], radius: 2 * scale };
      const near = { points: [point(2)], radius: 2 * scale };
      for (const floor of [undefined, scale]) {
        const bound = AutoMovieGeometryPhysics.preparePhysicalShapeGjk(floor);
        for (const seed of [undefined, point(1), point(-1)]) {
          const held = bound(ball, bar, seed);
          for (const other of [bar, far, near]) {
            // The origin projects inside the bar. The same axial gap occurs
            // for a single point core at its foot, before both radii.
            const distance = other === near ? -scale : 2 * scale;
            for (const side of [bound(ball, other, seed), bound(other, ball, seed)]) {
              assert.ok(side.lower <= distance && distance <= side.upper);
              if (distance > 0) {
                assert.ok(side.lower > 0 && side.axis !== undefined);
              } else assert.ok(side.upper < 0 && side.axis === undefined);
            }
          }
          for (const broken of [{ points: [], radius: 1 }, { ...bar, radius: -scale }])
            for (const refusal of [bound(ball, broken, seed), bound(broken, ball, seed)])
              assert.deepEqual(refusal, { lower: -Infinity, upper: Infinity });
          assert.deepEqual(bound(ball, bar, seed), held);
        }
      }
    }
  }
});
