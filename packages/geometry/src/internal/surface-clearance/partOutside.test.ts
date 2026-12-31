import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawPartForm } from "../part-model/drawPartForm";
import { INDEPENDENT_OUTSIDE } from "./INDEPENDENT_OUTSIDE";
import { measureDrawnClearance } from "./measureDrawnClearance";
import { partOutside } from "./partOutside";
import { prepareOutside } from "./prepareOutside";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const ball: IAutoMovieRigSolid = {
  id: "cover", kind: "sphere", radius: 1, transform: STILL, material: "rubber",
};

function drawing(positions: number[], indices: IAutoMovieMesh["indices"]): IAutoMovieModelPart {
  return {
    id: "cover", attachedBone: null, material: null, name: null, transform: null,
    geometry: { type: "mesh", mesh: { positions, indices, normals: null, uvs: null, skin: null } },
  };
}

test("one convex solid measures each used drawing vertex once and skips unused positions", () => {
  const distance = prepareOutside(ball)!;
  for (const count of [8, 16]) {
    const points: number[] = [0, 0, 0];
    const faces: number[] = [];
    for (let i = 0; i <= count; ++i) {
      points.push(1, (i * 0.75) / count, 0);
      if (i > 0) faces.push(0, i, i + 1);
    }
    for (let i = 0; i < count; ++i) points.push(10 + i, 0, 0);
    let visits = 0;
    const offset = partOutside(drawing(points, Uint32Array.from(faces)), STILL, [{
      id: ball.id,
      distance(point) {
        ++visits;
        return distance(point);
      },
    }]);
    assert.equal(offset, 0.25);
    assert.equal(visits, count + 2);
  }
});

test("a replacement drawing can extend beyond the unchanged physical box", () => {
  const box: IAutoMovieRigSolid = {
    id: "cover", kind: "box", transform: STILL, material: "rubber",
    halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
  };
  const solids = [{ id: box.id, distance: prepareOutside(box)! }];
  const part = drawing([], null);
  for (const size of [0.2, 0.3, 0.2]) {
    const result = drawPartForm({
      type: "bevel", width: size, height: size, depth: size, inset: 0.02,
    });
    assert.ok(result.success);
    const mesh = result.value;
    const original = structuredClone(mesh);
    const offset = partOutside({ ...part, geometry: { type: "mesh", mesh } }, STILL, solids);
    // A bevel corner leaves one coordinate at half-width and insets the other two.
    const expected = size === 0.2 ? 0 : Math.sqrt(0.05 * 0.05 + 2 * 0.03 * 0.03);
    assert.ok(Math.abs(offset - expected) <= Number.EPSILON);
    assert.deepEqual(mesh, original);
  }
});

test("rigid drawing excess follows the placed link and the current shape at the boundary", () => {
  const points = [0, 0, 0, 0.25, 0, 0, 0.25, 0.25, 0];
  const part = drawing(points, null);
  const frames = new Map([
    ["root", STILL],
    ["hinge", { position: { x: 0.25, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } }],
  ]);
  const measure = () => measureDrawnClearance({
    links: [{ id: "root", mass: null, solids: [] }, { id: "hinge", mass: null, solids: [ball] }],
    frames,
    rootLinkId: "root",
    partsByLink: new Map([["hinge", [part.id]]]),
    placedPartIds: new Set([part.id]),
    drawing: [part],
  });
  for (const delta of [-Number.EPSILON, 0, Number.EPSILON, 0.25, 0]) {
    points[0] = 1.25 + delta;
    assert.equal(measure().hinge, Math.max(0, delta));
  }
  frames.set("hinge", STILL);
  assert.equal(measure().hinge, 0.25);
});

test("two solids retain the face bound when the vertices lie in separate solids", () => {
  const other = { ...ball, transform: { ...STILL, position: { x: 3, y: 0, z: 0 } } };
  const solids = [ball, other].map((solid) => ({
    id: solid.id, distance: prepareOutside(solid)!,
  }));
  const part = drawing([0, 0, 0, 3, 0, 0, 0, 0.25, 0], [0, 1, 2]);
  assert.equal(partOutside(part, STILL, solids), 2);
  assert.equal(partOutside(part, STILL, []), Infinity);
});

test.each([8, 16])("removes covered faces while keeping shared corners of %i pairs", (count) => {
  const points: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i < count; ++i) {
    const y = i / (2 * count);
    points.push(0, y, 0, 0, y, 0.25, 0.25, y, 0, 3, y, 0);
    const a = 4 * i;
    faces.push(a, a + 1, a + 2, a + 1, a + 2, a + 3);
  }
  const part = drawing(points, Uint32Array.from(faces));
  for (const centers of [[0, 3, 1.5], [3, 1.5, 0], [3, 1.5, 5]]) {
    const visits: number[] = [];
    const solids = centers.map((x, index) => {
      visits.push(0);
      const measure = prepareOutside({
        ...ball, transform: { ...STILL, position: { x, y: 0, z: 0 } },
      })!;
      const distance = (point: IAutoMovieVector3): number => {
        visits[index] = visits[index]! + 1;
        return measure(point);
      };
      Object.defineProperty(distance, INDEPENDENT_OUTSIDE, { value: distance });
      return { id: String(index), distance };
    });
    const active = partOutside(part, STILL, solids);
    const remaining = (centers[0] === 0 ? 3 : 4) * count;
    assert.deepEqual(visits, [4 * count, remaining, remaining]);
    visits.fill(0);
    // Plain callbacks must retain every call in the dense calculation.
    const dense = partOutside(part, STILL, solids.map(({ id, distance }) => ({
      id, distance: (point: IAutoMovieVector3) => distance(point),
    })));
    assert.deepEqual(visits, [4 * count, 4 * count, 4 * count]);
    assert.equal(active, dense);
    assert.ok(active > 0);
  }
});

test("faces referencing unavailable vertices leave the drawing offset unknown", () => {
  const points = [0, 0, 0, 0.25, 0, 0, 0, 0.25, 0];
  for (const indices of [[0, 1, 3], [0, 1, 2, 0], [0, -1, 2]]) {
    const far = measureDrawnClearance({
      links: [{ id: "root", mass: null, solids: [ball] }],
      frames: new Map([["root", STILL]]),
      rootLinkId: "root",
      partsByLink: new Map([["root", ["cover"]]]),
      placedPartIds: new Set(["cover"]),
      drawing: [drawing(points, indices)],
    });
    assert.deepEqual(far, {});
  }
});
