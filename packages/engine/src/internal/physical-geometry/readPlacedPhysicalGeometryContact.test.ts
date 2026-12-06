import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPlacedPhysicalGeometryShape } from "./IPlacedPhysicalGeometryShape";
import { createNativePhysicalGeometryQueries } from "./createNativePhysicalGeometryQueries";
import { readPlacedPhysicalGeometryContact } from "./readPlacedPhysicalGeometryContact";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;

describe("readPlacedPhysicalGeometryContact", () => {
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
  const LOCAL = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  const SPHERE: IAutoMoviePhysicalShape = { kind: "sphere", id: "s", radius: 0.125, material: "solid", transform: LOCAL };
  const BOX: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "b",
    halfExtents: { x: 0.125, y: 0.125, z: 0.125 },
    material: "solid",
    transform: LOCAL,
  };
  /** A shape at x whose exact world box is its 0.125 m half width around x. */
  function placed(body: string, x: number, shape: IAutoMoviePhysicalShape): IPlacedPhysicalGeometryShape {
    return {
      collider: { body, bone: "root", shape, pose: { position: { x, y: 0, z: 0 }, rotation: IDENTITY } },
      bounds: { min: { x: x - 0.125, y: -0.125, z: -0.125 }, max: { x: x + 0.125, y: 0.125, z: 0.125 } },
    };
  }

  test("reports a 0.25 m gap between rounds only within the prediction", () => {
    const geometry: Queries = createNativePhysicalGeometryQueries();
    const a = placed("left", 0, SPHERE);
    const b = placed("right", 0.5, SPHERE);
    assert.equal(readPlacedPhysicalGeometryContact(geometry, a, b, 3, 0.2), null);
    const receipt: IAutoMovieContactReceipt | null = readPlacedPhysicalGeometryContact(geometry, a, b, 3, 0.25);
    assert.ok(receipt !== null);
    assert.equal(receipt.id, "geometry:left/root/s:right/root/s:3");
    assert.equal(receipt.separation, 0.25);
    assert.equal(receipt.compression, 0);
    assert.deepEqual(receipt.point, { x: 0.25, y: 0, z: 0 });
    // The round pair never binds convex geometry.
    assert.equal(a.native, undefined);
  });

  test("binds convex geometry on its first witness only and keeps it", () => {
    const geometry: Queries = createNativePhysicalGeometryQueries();
    const a = placed("left", 0, BOX);
    const b = placed("right", 0.5, BOX);
    // The broad phase refuses before any narrow-phase binding.
    assert.equal(readPlacedPhysicalGeometryContact(geometry, a, b, 0, 0.2), null);
    assert.equal(a.native, undefined);
    const receipt = readPlacedPhysicalGeometryContact(geometry, a, b, 0, 0.25);
    assert.ok(receipt !== null && Math.abs(receipt.separation - 0.25) < 1e-12);
    const bound = a.native;
    assert.ok(bound !== undefined && b.native !== undefined);
    readPlacedPhysicalGeometryContact(geometry, a, b, 1, 0.25);
    assert.equal(a.native, bound);
  });

  test("delegates a foreign provider and refuses a negative prediction", () => {
    const calls: unknown[][] = [];
    const foreign: Pick<Queries, "contact"> = {
      contact: (...args: unknown[]): null => {
        calls.push(args);
        return null;
      },
    };
    const a = placed("left", 0, SPHERE);
    const b = placed("right", 0.5, SPHERE);
    assert.equal(readPlacedPhysicalGeometryContact(foreign, a, b, 2, 0.5), null);
    assert.deepEqual(calls, [[a.collider, b.collider, 2, 0.5]]);
    assert.throws(() => readPlacedPhysicalGeometryContact(createNativePhysicalGeometryQueries(), a, b, 2, -1));
  });
});
