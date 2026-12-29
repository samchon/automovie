import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { identity } from "../rigid-transforms/transform/identity";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { widgetModel } from "../test/model/widgetModel";
import { fewerRows } from "./fewerRows";
import { modelCrossings } from "./modelCrossings";

function boxPart(
  id: string,
  tx: number,
  ty: number,
  tz: number,
  width: number,
  height: number,
  depth: number,
): IAutoMovieModelPart {
  return {
    id,
    name: id,
    material: null,
    attachedBone: null,
    geometry: {
      type: "primitive",
      shape: { type: "box", width, height, depth },
    },
    transform: {
      ...identity(),
      translation: { x: tx, y: ty, z: tz },
    },
  };
}

function readMesh(part: IAutoMovieModelPart): IAutoMovieMesh {
  return realizeGeometry(part.geometry, "complete").mesh;
}

describe("modelCrossings coplanar seam handling", (): void => {
  test("resolves a vertical segment lying on the shared seam between two adjacent prisms without throwing or double-counting", (): void => {
    const left: IAutoMovieModelPart = boxPart("left", -0.5, 0, 0, 1, 0.04, 1);
    const right: IAutoMovieModelPart = boxPart("right", 0.5, 0, 0, 1, 0.04, 1);
    const top = { x: 0, y: 0.1, z: 0 };
    const bottom = { x: 0, y: -0.1, z: 0 };

    const down: number = modelCrossings([left, right], readMesh, top, bottom);
    const up: number = modelCrossings([left, right], readMesh, bottom, top);
    assert.equal(down, 2);
    assert.equal(up, 2);
  });

  test("resolves a symmetry-plane segment entering a solid along a shared interior wall", (): void => {
    const left: IAutoMovieModelPart = boxPart("left", -0.5, 0, 0, 1, 1, 1);
    const right: IAutoMovieModelPart = boxPart("right", 0.5, 0, 0, 1, 1, 1);
    const outside = { x: 0, y: 0, z: -1 };
    const inside = { x: 0, y: 0, z: 0 };

    assert.equal(modelCrossings([left, right], readMesh, outside, inside), 1);
    assert.equal(modelCrossings([left, right], readMesh, inside, outside), 1);
  });

  test("counts each closed segment endpoint and coincident triangle hit only once", (): void => {
    const part = boxPart("unit", 0, 0, 0, 2, 2, 2);
    const a = { x: 0, y: 0, z: -1 };
    const b = { x: 0, y: 0, z: 1 };
    const centre = { x: 0, y: 0, z: 0 };
    assert.equal(modelCrossings([part, part], readMesh, a, b), 2);
    assert.equal(modelCrossings([part, boxPart("other", 0, 0, 0, 2, 2, 2)], readMesh, a, b), 4);
    assert.equal(modelCrossings([part], readMesh, b, a), 2);
    assert.equal(modelCrossings([part], readMesh, centre, a), 1);
    assert.equal(modelCrossings([part], readMesh, centre, { ...b, z: 1 - Number.EPSILON }), 0);
    assert.throws(() => modelCrossings([part], (p) => ({
      ...readMesh(p), indices: [0, 1],
    }), a, b), /Invalid triangle list/u);
  });

  test("a reader selecting the same box twice counts its two end faces once", (): void => {
    const { view } = createCachedModelHarness();
    const prepared = view.prepare(widgetModel({
      parts: [{ id: "unit", shape: { type: "box", width: 2, height: 2, depth: 2 }, color: "#222222", roughness: 0.5 }],
    }), { tables: ["crossings"], sites: [] });
    assert.ok(prepared.success);
    const hit = prepared.value.read({
      type: "crossings", state: {}, parts: ["unit", "unit"],
      from: { at: { x: 0, y: 0, z: -1 } }, to: { at: { x: 0, y: 0, z: 1 } },
    });
    assert.ok(hit.success);
    assert.equal(hit.value.count, 2);
  });

  test("still rejects zero-length segments", (): void => {
    const cube: IAutoMovieModelPart = boxPart("cube", 0, 0, 0, 1, 1, 1);
    const point = { x: 0, y: 0, z: 0 };
    assert.throws(
      () => modelCrossings([cube], readMesh, point, point),
      /Crossings require a nonzero segment/,
    );
  });

  test("preserves seam crossings under large longitudinal translation and bounds omitted follow rows (#8246)", (): void => {
    // 1. Translate two-prism seam and vertical segment together by 2^31 along Y.
    const yShift: number = 2147483648;
    const left: IAutoMovieModelPart = boxPart("left", -0.5, yShift, 0, 1, 0.0625, 1);
    const right: IAutoMovieModelPart = boxPart("right", 0.5, yShift, 0, 1, 0.0625, 1);
    const top = { x: 0, y: yShift + 0.125, z: 0 };
    const bottom = { x: 0, y: yShift - 0.125, z: 0 };
    assert.equal(modelCrossings([left, right], readMesh, top, bottom), 2);
    assert.equal(modelCrossings([left, right], readMesh, bottom, top), 2);

    // 2. fewerRows enforces permitted-slope corridors so no omitted row exceeds weldDistance from the final chord.
    const rows = [
      { leader: 0, follower: 0 },
      { leader: 1, follower: 0.25 + 1.2e-12 },
      { leader: 2, follower: 0.5 + 0.9e-12 },
      { leader: 3, follower: 0.75 },
      { leader: 4, follower: 1 },
    ];
    const reduced = fewerRows(rows);
    assert.ok(reduced.length >= 3, `expected drift row to be kept, got ${reduced.length} rows`);
    for (const row of rows) {
      let segIdx: number = 0;
      while (segIdx + 1 < reduced.length - 1 && reduced[segIdx + 1]!.leader < row.leader) {
        ++segIdx;
      }
      const a = reduced[segIdx]!;
      const b = reduced[segIdx + 1]!;
      const interp: number =
        a.follower + ((b.follower - a.follower) * (row.leader - a.leader)) / (b.leader - a.leader);
      assert.ok(Math.abs(interp - row.follower) <= 1e-12, `row leader=${row.leader} err=${Math.abs(interp - row.follower)}`);
    }
  });
});
