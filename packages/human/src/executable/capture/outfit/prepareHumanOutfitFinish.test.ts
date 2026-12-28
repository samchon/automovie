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

// The five triangles belong to two narrow bands and the three areas they
// cannot certify. All the coordinates are synthetic and nothing is rendered.
for (const [part, triangle] of [["torso", 2], ["left leg", 3], ["right leg", 4]] as const)
  test(`a hoodie and trousers must cover the ${part} in the finished drawing at every pose`, (): void => {
    const patches = [[0.25, 0.4], [0.25, 0.26], [0.25, 0.34], [0.12, 0.12], [0.42, 0.12]] as const;
    const skin: IAutoMovieDressingSurface = {
      type: "surface",
      positions: patches.flatMap(([x, y]) => [x, y, 0, x + 0.01, y, 0, x, y + 0.01, 0]),
      indices: Array.from({ length: 15 }, (_, i) => i),
      joints: {
        leftUpperLeg: { x: 0.12, y: 0.25, z: 0 },
        rightUpperLeg: { x: 0.42, y: 0.25, z: 0 },
        neck: { x: 0.27, y: 0.5, z: 0 },
        leftFoot: { x: 0.12, y: 0, z: 0 },
        rightFoot: { x: 0.42, y: 0, z: 0 },
      },
    };
    const from = ["leftUpperLeg", "rightUpperLeg"];
    const to = ["neck"];
    const bands: IAutoMovieGarmentCoverage = {
      standoff: coverage.standoff,
      regions: ["chest", "pelvis"].map((name, i) => ({
        name, by: [i ? "trousers" : "hoodie"],
        parts: [{ bounds: [
          { type: "beyond", from, to, share: i ? 0 : 0.55 },
          { type: "before", from, to, share: i ? 0.1 : 0.7 },
        ] }],
      })),
    };
    const layers = ["trousers", "hoodie"].map((name) => ({ ...layer, name }));
    const finish = prepareHumanOutfitFinish(skin, bands, layers.map(({ name }) => ({ ...shirt, id: name })), {
      layers,
      update(_skin, buffers) {
        for (const buffer of buffers) buffer.set(layer.positions);
        return { success: true, regions: [] };
      },
    });
    const buffers = finish.layers.map(({ positions }) => new Float32Array(positions.length));
    const rest = Float64Array.from(skin.positions);
    assert.ok(finish.update(rest, buffers).success);
    const moved = rest.slice();
    for (let v = 0; v < 3; ++v) moved[9 * triangle + 3 * v]! += 1;
    const result = finish.update(moved, buffers);
    assert.equal(result.success, false);
    assert.ok(result.regions.filter(({ name }) => name === "chest" || name === "pelvis")
      .every(({ success }) => success));
    assert.ok(result.regions.some(({ name, uncovered }) => name === part && uncovered > 0));
    assert.ok(finish.update(rest, buffers).success);
  });
