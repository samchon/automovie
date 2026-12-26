import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeNormal } from "./preparePhysicalShapeNormal";

describe("preparePhysicalShapeNormal", () => {
  it("preserves the nearest plane under a common translation", () => {
    const half = [-0.5, 0.5];
    const hull: IAutoMoviePhysicalShape = {
      id: "cube",
      kind: "hull",
      material: "solid",
      transform: POSE,
      points: half.flatMap((x) =>
        half.flatMap((y) => half.map((z) => ({ x, y, z }))),
      ),
    };
    const failures: string[] = [];
    for (const shape of [BOX, hull]) {
      const prepare = preparePhysicalShapeNormal(shape);
      for (const x of [0, 1099511627776, -1099511627776]) {
        const normal = prepare({ ...POSE, position: { x, y: 0, z: 0 } });
        for (const y of half) {
          const axis = normal({ x, y, z: 0 }, { x: 0, y: 0, z: 1 });
          if (axis.x !== 0 || axis.y !== Math.sign(y) || axis.z !== 0)
            failures.push([shape.kind, x, y, axis.x, axis.y, axis.z].join("/"));
        }
      }
    }
    assert.deepEqual(failures, []);
  });

  it("preserves the radial direction under a common translation", () => {
    const prepare = preparePhysicalShapeNormal({
      id: "sphere",
      kind: "sphere",
      material: "solid",
      transform: POSE,
      radius: 0.5,
    });
    const fallback = { x: 1, y: 0, z: 0 };
    const failures: number[] = [];
    for (const x of [0, 1099511627776, -1099511627776]) {
      const centre = { x, y: 0, z: 0 };
      const normal = prepare({ ...POSE, position: centre });
      const axis = normal({ x, y: 0.5, z: 0 }, fallback);
      if (axis.x !== 0 || axis.y !== 1 || axis.z !== 0 ||
        normal(centre, fallback) !== fallback) failures.push(x);
    }
    assert.deepEqual(failures, []);
  });

  it("reads a collider offset once across frames and surface points", () => {
    let reads: number = 0;
    const normal = preparePhysicalShapeNormal({
      id: "offset",
      kind: "sphere",
      material: "solid",
      transform: {
        ...POSE,
        get position(): IAutoMovieVector3 {
          ++reads;
          return { x: 0, y: 1, z: 0 };
        },
      },
      radius: 1,
    });
    const direction = normal({ ...POSE, position: { x: 1, y: 0, z: 0 } });
    const fallback: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.deepEqual(direction({ x: 2, y: 1, z: 0 }, fallback), { x: 1, y: 0, z: 0 });
    assert.deepEqual(direction({ x: 1, y: 0, z: 0 }, fallback), { x: 0, y: -1, z: 0 });
    assert.deepEqual(normal(POSE)({ x: 0, y: 2, z: 0 }, fallback), { x: 0, y: 1, z: 0 });
    assert.equal(reads, 1);
  });

  it("borrows the fallback only where the sphere has no radial direction", () => {
    const normal = preparePhysicalShapeNormal({
      id: "sphere",
      kind: "sphere",
      material: "solid",
      transform: POSE,
      radius: 0.5,
    })(POSE);
    const fallback: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.equal(normal(POSE.position, fallback), fallback);
    assert.deepEqual(normal({ x: 0, y: 0.5, z: 0 }, fallback), {
      x: 0,
      y: 1,
      z: 0,
    });
  });

  it("answers the face of least depth, and the first of those that tie", () => {
    const normal = preparePhysicalShapeNormal(BOX)(POSE);
    const fallback: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    // A millimetre from the edge the other face has no share.
    assert.deepEqual(normal({ x: 0.499, y: 0.5, z: 0 }, fallback), { x: 0, y: 1, z: 0 });
    assert.deepEqual(normal({ x: 0.5, y: 0.499, z: 0 }, fallback), { x: 1, y: 0, z: 0 });
    for (const off of [-1e-12, 0, 1e-12])
      assert.deepEqual(normal({ x: 0.5, y: 0.5 + off, z: 0 }, fallback), { x: 1, y: 0, z: 0 });
    // A depth difference above sqrt(2) times the weld distance leaves the bisector.
    assert.deepEqual(normal({ x: 0.5, y: 0.5 + 1.2e-12, z: 0 }, fallback), { x: 0, y: 1, z: 0 });
  });

  it("borrows the fallback on a hull whose points span no volume", () => {
    const sheet: IAutoMoviePhysicalShape = {
      id: "sheet",
      kind: "hull",
      material: "solid",
      transform: POSE,
      points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    };
    const fallback: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    for (const blend of [0, 0.005])
      assert.equal(preparePhysicalShapeNormal(sheet, undefined, blend)(POSE)({ x: 0.2, y: 0.2, z: 0 }, fallback), fallback);
  });

  it("balances the two incident box faces on an edge that gives", () => {
    const normal = preparePhysicalShapeNormal(BOX, undefined, 0.005)(POSE);
    const actual: IAutoMovieVector3 = normal(
      { x: 0.5, y: 0.5, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    assert(Math.abs(actual.x - Math.SQRT1_2) < 1e-15);
    assert(Math.abs(actual.y - Math.SQRT1_2) < 1e-15);
    assert.equal(actual.z, 0);
  });
});

const POSE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const BOX: IAutoMoviePhysicalShape = {
  id: "box",
  kind: "box",
  material: "solid",
  transform: POSE,
  halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
};
