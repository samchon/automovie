import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDressingSurface,
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanOutfitFinish } from "./prepareHumanOutfitFinish";

const wearer: IAutoMovieDressingSurface = {
  type: "surface",
  positions: [0.25, 0.25, 0, 0.375, 0.25, 0, 0.25, 0.375, 0],
  indices: [0, 1, 2],
  joints: { low: { x: 0, y: 0, z: 0 }, high: { x: 0, y: 1, z: 0 } },
};
const coverage: IAutoMovieGarmentCoverage = {
  standoff: { minimum: 0.001, maximum: 0.03 },
  regions: [{
    name: "patch", by: ["shirt"],
    parts: [{ bounds: [{ type: "beyond", from: ["low"], to: ["high"], share: 0.2 }] }],
  }],
};
const topology: IAutoMovieGarmentTopology = {
  flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
  panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
  masses: [1, 1, 1], seams: [], rims: [],
};
const shirt: Parameters<typeof prepareHumanOutfitFinish>[2][number] = { id: "shirt", topology, thickness: 0.002 };
const layer: IAutoMovieGarmentStretchFit.ILayer = {
  name: shirt.id, color: AutoMovieGeometryMath.srgbHexToLinearColor("#ffffff"),
  positions: Float64Array.of(0, 0, 0.01, 1, 0, 0.01, 0, 1, 0.01), indices: topology.indices,
};

test("finished faces follow the fitted patch and a stale drawing leaves the whole patch bare", (): void => {
  const rest: Float64Array = Float64Array.from(wearer.positions);
  const moved: Float64Array = rest.map((value: number, i: number): number => i % 3 ? value : value + 0.625);
  let stale: boolean = false;
  const finish: ReturnType<typeof prepareHumanOutfitFinish> = prepareHumanOutfitFinish(wearer, coverage, [shirt], {
    layers: [layer],
    update(skin: ArrayLike<number>, buffers: readonly Float32Array[]): IAutoMovieGarmentStretchFit.IReport {
      const shift: number = stale ? 0 : skin[0]! - rest[0]!;
      buffers[0]!.set(layer.positions.map((value: number, i: number): number => i % 3 ? value : value + shift));
      // A successful report about the solved cloth cannot certify a stale finish.
      return { success: true, regions: [{
        name: "patch", success: true, required: 1 / 128, uncovered: 0, unresolved: 0, reason: null,
      }] };
    },
  });
  const draw: Float32Array = new Float32Array(finish.layers[0]!.positions.length);
  assert.ok(draw.length > layer.positions.length);
  assert.ok(finish.update(rest, [draw]).success);
  const first: Float32Array = draw.slice();
  assert.ok(finish.update(moved, [draw]).success);
  assert.notDeepEqual(draw, first);
  const posed: Float32Array = draw.slice();
  stale = true;
  const failed: IAutoMovieGarmentStretchFit.IReport = finish.update(moved, [draw]);
  assert.equal(failed.success, false);
  assert.equal(failed.regions[0]!.uncovered, 1 / 128);
  stale = false;
  assert.ok(finish.update(moved, [draw]).success);
  assert.deepEqual(draw, posed);
  assert.ok(finish.update(rest, [draw]).success);
  assert.deepEqual(draw, first);
});

test("finished faces preserve a failed physical fit and reject a replacement layer or triangle", (): void => {
  const failure: IAutoMovieGarmentStretchFit.IReport = { success: false, findings: ["crossing"], regions: [] };
  const fit: IAutoMovieGarmentStretchFit = {
    layers: [layer], update: (): IAutoMovieGarmentStretchFit.IReport => failure,
  };
  const finish: ReturnType<typeof prepareHumanOutfitFinish> = prepareHumanOutfitFinish(wearer, coverage, [shirt], fit);
  const draw: Float32Array = new Float32Array(finish.layers[0]!.positions.length);
  assert.equal(finish.update(wearer.positions, [draw]), failure);
  assert.throws(() => prepareHumanOutfitFinish(wearer, coverage, [shirt], { ...fit, layers: [] }), /every fitted layer/u);
  for (const other of [{ ...layer, name: "coat" }, { ...layer, indices: [0, 2, 1] }])
    assert.throws(() => prepareHumanOutfitFinish(wearer, coverage, [shirt], {
      ...fit, layers: [other],
    }), /Changed fitted surface/u);
});
