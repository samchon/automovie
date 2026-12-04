import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanVariationDrawBasis } from "./humanVariationDrawBasis";

test(
  "builds a right-handed orthonormal basis along the supplied direction",
  () => {
    function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
      return a.x * b.x + a.y * b.y + a.z * b.z;
    }
    for (const direction of [
      { x: 0.3, y: -0.2, z: 2 },
      { x: 0, y: 5, z: 0.01 },
      { x: 0, y: 0, z: 0 },
    ]) {
      const [a, b, c] = humanVariationDrawBasis(direction) as [
        IAutoMovieVector3,
        IAutoMovieVector3,
        IAutoMovieVector3,
      ];
      const length: number = Math.hypot(direction.x, direction.y, direction.z);
      const along: IAutoMovieVector3 =
        length > 0
          ? {
            x: direction.x / length,
            y: direction.y / length,
            z: direction.z / length,
          }
          : { x: 0, y: 0, z: 1 };
      const det: number =
        a.x * (b.y * c.z - b.z * c.y) -
        a.y * (b.x * c.z - b.z * c.x) +
        a.z * (b.x * c.y - b.y * c.x);
      assert.ok(
        Math.abs(dot(a, along) - 1) <= 1e-9 &&
        Math.abs(dot(a, b)) <= 1e-9 &&
        Math.abs(dot(a, c)) <= 1e-9 &&
        Math.abs(dot(b, c)) <= 1e-9 &&
        Math.abs(dot(b, b) - 1) <= 1e-9 &&
        Math.abs(dot(c, c) - 1) <= 1e-9 &&
        Math.abs(det - 1) <= 1e-9,
        `the basis of (${direction.x}, ${direction.y}, ${direction.z}) is right-handed, orthonormal and along it`,
      );
    }
  },
);
