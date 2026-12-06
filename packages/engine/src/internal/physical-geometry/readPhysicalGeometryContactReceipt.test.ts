import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "ball",
  radius: 0.5,
  material: "rubber",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};
const A: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose"> = {
  body: "left",
  bone: "hand",
  shape: SPHERE,
};
const B: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose"> = {
  body: "right",
  bone: "head",
  shape: { ...SPHERE, id: "skull", material: "bone" },
};

function box(x: number): IAutoMoviePhysicalShapeBounds.IResult {
  return { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } };
}

function witness(distance: number): IAutoMoviePhysicalShapePairContact {
  return {
    distance,
    normal: { x: 1, y: 0, z: 0 },
    pointA: { x: 1, y: 0.5, z: 0.25 },
    pointB: { x: 1 + distance, y: 0.5, z: 0.75 },
  };
}

describe("readPhysicalGeometryContactReceipt", () => {
  test("skips the witness for boxes apart beyond the prediction on any axis", () => {
    let reads: number = 0;
    const read = (): IAutoMoviePhysicalShapePairContact => {
      ++reads;
      return witness(0);
    };
    // The boxes are 0.25 apart on x.
    assert.equal(
      readPhysicalGeometryContactReceipt(A, B, 0, 0.2, box(0), box(1.25), read),
      null,
    );
    assert.equal(
      readPhysicalGeometryContactReceipt(A, B, 0, 0.2, box(1.25), box(0), read),
      null,
    );
    assert.equal(reads, 0);
  });

  test("reads the witness for boxes within the prediction and refuses a farther pair", () => {
    let reads: number = 0;
    const read = (): IAutoMoviePhysicalShapePairContact => {
      ++reads;
      return witness(0.375);
    };
    assert.equal(
      readPhysicalGeometryContactReceipt(A, B, 0, 0.25, box(0), box(1.25), read),
      null,
    );
    assert.equal(reads, 1);
  });

  test("returns the exact receipt with the mid point and the clamped compression", () => {
    const touching: IAutoMovieContactReceipt | null =
      readPhysicalGeometryContactReceipt(A, B, 2.5, 0, box(0), box(1), () =>
        witness(-0.25),
      );
    assert.deepEqual(touching, {
      id: "geometry:left/hand/ball:right/head/skull:2.5",
      source: "geometric",
      start: 2.5,
      end: 2.5,
      a: { body: "left", bone: "hand", shape: "ball", material: "rubber" },
      b: { body: "right", bone: "head", shape: "skull", material: "bone" },
      point: { x: 0.875, y: 0.5, z: 0.5 },
      normal: { x: 1, y: 0, z: 0 },
      impulse: null,
      separation: -0.25,
      compression: 0.25,
    });
    const apart: IAutoMovieContactReceipt | null =
      readPhysicalGeometryContactReceipt(A, B, 0, 0.5, box(0), box(1.25), () =>
        witness(0.25),
      );
    assert.equal(apart?.separation, 0.25);
    assert.equal(apart?.compression, 0);
  });
});
