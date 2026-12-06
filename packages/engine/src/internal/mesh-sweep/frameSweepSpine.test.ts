import type {
  IAutoMovieSweepFrame,
  IAutoMovieSweepPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameSweepSpine } from "./frameSweepSpine";

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  what: string,
): void {
  assert.ok(
    Math.abs(actual.x - expected.x) <= 1e-12 &&
      Math.abs(actual.y - expected.y) <= 1e-12 &&
      Math.abs(actual.z - expected.z) <= 1e-12,
    `${what}: ${JSON.stringify(actual)}`,
  );
}

describe("frameSweepSpine", () => {
  test("passes a straight spine's points at their chord-length shares with a fixed frame", () => {
    const path: IAutoMovieSweepPath = frameSweepSpine({
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: 0, y: 0, z: 3 },
      ],
      // The tangent part of the start normal is removed.
      normal: { x: 1, y: 0, z: 1 },
    });
    assert.ok(Math.abs(path.length - 3) <= 1e-12, `${path.length}`);
    for (const [u, z] of [
      [0, 0],
      [1 / 3, 1],
      [1, 3],
    ] satisfies [number, number][]) {
      near(path.point(u), { x: 0, y: 0, z }, `point ${u}`);
      near(path.tangent(u), { x: 0, y: 0, z: 1 }, `tangent ${u}`);
      const frame: IAutoMovieSweepFrame = path.frame(u);
      near(frame.origin, { x: 0, y: 0, z }, `origin ${u}`);
      near(frame.x, { x: 1, y: 0, z: 0 }, `x ${u}`);
      // Right-handed: x cross y is the normal along the tangent.
      near(frame.y, { x: 0, y: 1, z: 0 }, `y ${u}`);
      near(frame.normal, { x: 0, y: 0, z: 1 }, `normal ${u}`);
    }
  });

  test("keeps the out-of-plane axis of a planar spine fixed, adding no twist", () => {
    const path: IAutoMovieSweepPath = frameSweepSpine({
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 1 },
        { x: 2, y: 0, z: 0 },
      ],
      normal: { x: 0, y: 1, z: 0 },
    });
    for (const u of [0, 0.2, 0.5, 0.8, 1]) {
      const frame: IAutoMovieSweepFrame = path.frame(u);
      near(frame.x, { x: 0, y: 1, z: 0 }, `x ${u}`);
      near(frame.normal, path.tangent(u), `normal ${u}`);
    }
    // The symmetric arch is level at its middle point.
    near(path.point(0.5), { x: 1, y: 0, z: 1 }, "apex");
    near(path.tangent(0.5), { x: 1, y: 0, z: 0 }, "apex tangent");
  });

  test("refuses a degenerate spine or a start normal along the tangent", () => {
    for (const points of [
      [{ x: 0, y: 0, z: 0 }],
      [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
      ],
    ])
      assert.throws(() =>
        frameSweepSpine({ points, normal: { x: 1, y: 0, z: 0 } }),
      );
    assert.throws(() =>
      frameSweepSpine({
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
        ],
        normal: { x: 0, y: 0, z: 2 },
      }),
    );
  });
});
