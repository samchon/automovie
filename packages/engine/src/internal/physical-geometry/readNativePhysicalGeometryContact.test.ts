import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNativePhysicalGeometryContact } from "./readNativePhysicalGeometryContact";

const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "ball",
  radius: 0.5,
  material: "solid",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

function collider(
  body: string,
  x: number,
): IAutoMoviePreparePhysicalGeometry.ICollider {
  return {
    body,
    bone: "root",
    shape: SPHERE,
    pose: {
      position: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

describe("readNativePhysicalGeometryContact", () => {
  test("reads overlapping spheres with their depth and mid point", () => {
    const receipt: IAutoMovieContactReceipt | null =
      readNativePhysicalGeometryContact(collider("a", 0), collider("b", 0.75), 1);
    assert.ok(receipt);
    assert.equal(receipt.separation, -0.25);
    assert.equal(receipt.compression, 0.25);
    assert.deepEqual(receipt.point, { x: 0.375, y: 0, z: 0 });
    assert.deepEqual(receipt.normal, { x: 1, y: 0, z: 0 });
  });

  test("admits a gap only within the prediction", () => {
    const a = collider("a", 0);
    const b = collider("b", 1.25);
    assert.equal(readNativePhysicalGeometryContact(a, b, 0), null);
    assert.equal(readNativePhysicalGeometryContact(a, b, 0, 0.5)?.separation, 0.25);
  });

  test("refuses a negative prediction before reading either shape", () => {
    const unread: IAutoMoviePreparePhysicalGeometry.ICollider = {
      ...collider("a", 0),
      get shape(): never {
        throw new Error("Unexpected shape read");
      },
    };
    assert.throws(
      () => readNativePhysicalGeometryContact(unread, unread, 0, -1),
      /Invalid physical contact query time or prediction/,
    );
  });
});
