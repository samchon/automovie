import assert from "node:assert/strict";

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { test } from "vitest";

import { measureDressingCoverage } from "./measureDressingCoverage";

const wearer: IAutoMovieModelProducts["wearer"] = {
  positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2],
  joints: {
    leftUpperLeg: { x: 1, y: 0, z: 0 }, rightUpperLeg: { x: -1, y: 0, z: 0 },
    leftUpperArm: { x: 1, y: 1, z: 0 }, rightUpperArm: { x: -1, y: 1, z: 0 },
  },
};
const HIPS: IAutoMovieGarmentStretchSet.IBound["from"] = ["leftUpperLeg", "rightUpperLeg"];
const part: IAutoMovieGarmentStretchSet.IPart = {
  bounds: [
    { type: "beyond", from: HIPS, to: ["leftUpperArm", "rightUpperArm"], share: 0 },
    { type: "before", from: HIPS, to: ["leftUpperLeg"], share: 1 },
  ],
};
const coverage: IAutoMovieGarmentStretchSet.ICoverage = {
  standoff: { minimum: 0.25, maximum: 0.5 },
  regions: [{ name: "front", by: ["panel"], parts: [part, part] }],
};
const layer: IAutoMovieGarmentStretchFit.ILayer = {
  name: "panel", indices: [0, 1, 2], positions: new Float64Array(9),
  color: { r: 1, g: 0, b: 0, a: null, hex: "#ff0000" },
};

test("coverage uses the actual draw buffers, accepts closed standoff and never doubles area", (): void => {
  function read(depth: number, tip: number = depth): IAutoMovieGarmentStretchFit.IRegion {
    const draw: Float32Array = new Float32Array([0, 0, depth, 1, 0, depth, 0, 1, tip]);
    return measureDressingCoverage(wearer, wearer.positions, [layer, layer], [draw, draw], coverage).regions[0]!;
  }
  assert.deepEqual(read(0.25), {
    name: "front", success: true, required: 0.5, uncovered: 0, unresolved: 0, reason: null,
  });
  assert.ok(read(0.5).success);
  assert.equal(read(0.5 + AutoMovieGeometryMath.pow(2, -24)).uncovered, 0.5);
  assert.equal(read(-0.25).uncovered, 0.5);
  // Only the triangle above the halfway line lies outside the slab.
  assert.deepEqual(read(0.25, 0.75), {
    name: "front", success: false, required: 0.5, uncovered: 0.125, unresolved: 0, reason: null,
  });
  assert.equal(read(0, 0.5).uncovered, 0.375);
});

test("coverage follows neutral material bounds and measures area on the posed skin", (): void => {
  const posed: number[] = [0, 0, 0, 2, 0, 0, 0, 1, 0];
  const chart: number[] = [0, 0, 0.5, 2, 0, 0.5, 0, 1, 0.5];
  const contributors: [number, string][] = [];
  const result: IAutoMovieGarmentStretchFit.IReport = measureDressingCoverage(wearer, posed, [layer], [chart], {
    ...coverage, regions: [{ name: "half", by: ["panel"], parts: [{
      bounds: [{ type: "before", from: HIPS, to: ["leftUpperLeg"], share: 0.5 }],
    }] }],
  }, undefined, (triangle: number, name: string): void => { contributors.push([triangle, name]); });
  assert.ok(result.success);
  assert.deepEqual(contributors, [[0, "panel"]]);
  assert.equal(result.regions[0]!.required, 0.75);
});

test("each cloth face is read once across regions and distant branches stay clear", () => {
  const triangles: number[] = [];
  const data: number[] = [];
  for (let i = 0; i < 64; ++i) {
    triangles.push(3 * i, 3 * i + 1, 3 * i + 2);
    const x = i === 63 ? 0 : 2 + i;
    data.push(x, 0, 0.25, x + 1, 0, 0.25, x, 1, 0.25);
  }
  let reads = 0;
  const draw = new Proxy(data, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const result = measureDressingCoverage(wearer, wearer.positions, [{ ...layer, indices: triangles }], [draw], {
    ...coverage, regions: [coverage.regions[0]!, { ...coverage.regions[0]!, name: "other" }],
  });
  assert.ok(result.success);
  assert.equal(reads, data.length);
});
