import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlPrint } from "./crawlPrint";

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12;
}

describe("crawlPrint", () => {
  const at: IAutoMovieVector3 = { x: 0.2, y: 0.05, z: 0.4 };
  const centred = (j: number): number => j - 0.25;

  test("moves the first print by the landed share and later ones by their centred shares along the heading", () => {
    const print = crawlPrint({ frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 }, stride: 0.6, landed: 0.5 })(at, centred);
    assert.ok(close(print(0), { x: 0.2, y: 0.05, z: 0.4 + 0.6 * 0.5 }));
    assert.ok(close(print(1), { x: 0.2, y: 0.05, z: 0.4 + 0.6 * 0.75 }));
    assert.ok(close(print(3), { x: 0.2, y: 0.05, z: 0.4 + 0.6 * 2.75 }));
  });

  test("turns the print into the world by the frame's heading and origin", () => {
    // A quarter turn about +Y takes the frame's forward (+z) to world +x and
    // its left (+x) to world -z.
    const print = crawlPrint({ frame: { origin: { x: 1, y: 0, z: -2 }, yaw: 90 }, stride: 0.6, landed: 0.5 })(at, centred);
    assert.ok(close(print(0), { x: 1 + 0.7, y: 0.05, z: -2 - 0.2 }));
  });
});
