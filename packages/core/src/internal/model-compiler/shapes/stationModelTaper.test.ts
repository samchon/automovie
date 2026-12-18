import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeBar,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { stationModelTaper } from "./stationModelTaper";

const SABRE: IAutoMovieModelShapeBar = {
  type: "bar",
  length: 0.8,
  bend: 0.1,
  width: 0.006,
  depth: 0.03,
  taper: 0.5,
  segments: 8,
};

function axis(
  frame: IAutoMovieRigidTransform,
  along: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVector(frame.rotation, along);
}
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("stationModelTaper", () => {
  it("leaves the guard upright and ends on the point", () => {
    const guard = stationModelTaper(SABRE, { at: 0 });
    assert.ok(vclose(guard.position, { x: 0, y: 0, z: 0 }, 1e-15));
    assert.ok(vclose(axis(guard, X), Y, 1e-12));
    assert.ok(vclose(axis(guard, Y), X, 1e-12));
    const { x, y, z } = stationModelTaper(SABRE, { at: 1 }).position;
    assert.ok(nclose(Math.hypot(x, y, z), 0.8, 1e-12));
    assert.ok(nclose(z, -0.1, 1e-12));
  });

  it("runs along the blade wherever it stands", () => {
    const step: number = 1e-6;
    for (const at of [0.25, 0.5, 0.75]) {
      const before = stationModelTaper(SABRE, { at: at - step }).position;
      const after = stationModelTaper(SABRE, { at: at + step }).position;
      const along = axis(stationModelTaper(SABRE, { at }), X);
      assert.ok(nclose((after.z - before.z) / (after.y - before.y), along.z / along.y, 1e-8));
    }
  });

  it("stands on a flat and on each edge, facing out of them", () => {
    const flat = stationModelTaper(SABRE, { at: 0.5, angle: 0 });
    assert.ok(nclose(flat.position.x, 0.00225, 1e-12));
    assert.ok(vclose(axis(flat, Y), X, 1e-12));
    const middle = stationModelTaper(SABRE, { at: 0.5 }).position;
    for (const [angle, sign] of [
      [90, -1],
      [270, 1],
    ] as const) {
      const edge = stationModelTaper(SABRE, { at: 0.5, angle });
      assert.ok(
        nclose(
          Math.hypot(edge.position.y - middle.y, edge.position.z - middle.z),
          0.01125,
          1e-12,
        ),
      );
      assert.ok(sign * axis(edge, Y).z > 0);
    }
  });

  it("refuses a place off the blade and no direction", () => {
    assert.throws(() => stationModelTaper(SABRE, { at: 1.1 }), /off the bar/);
    assert.throws(
      () => stationModelTaper(SABRE, { at: 0.5, angle: Infinity }),
      /not finite/,
    );
  });
});
