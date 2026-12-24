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

test("distant faces of a cloth change no region, and a region covered once more is covered alike", () => {
  const triangles: number[] = [];
  const data: number[] = [];
  for (let i = 0; i < 64; ++i) {
    triangles.push(3 * i, 3 * i + 1, 3 * i + 2);
    const x = i === 63 ? 0 : 2 + i;
    data.push(x, 0, 0.25, x + 1, 0, 0.25, x, 1, 0.25);
  }
  const measure = (indices: number[]): IAutoMovieGarmentStretchFit.IReport =>
    measureDressingCoverage(wearer, wearer.positions, [{ ...layer, indices }], [data], {
      ...coverage, regions: [coverage.regions[0]!, { ...coverage.regions[0]!, name: "other" }],
    });
  const result = measure(triangles);
  assert.ok(result.success);
  assert.deepEqual(result.regions, measure(triangles.slice(-3)).regions);
  assert.deepEqual({ ...result.regions[1]!, name: result.regions[0]!.name }, result.regions[0]);
});

/** Columns round an upright tube, 10 degrees apart. The groove takes the two on each side of the first. */
const COLUMNS: number = 36;

/** An upright tube 400 mm tall, outward, whose wall stands at `radius` of the steps from the first column. */
function tube(radius: (steps: number) => number): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 8; ++row)
    for (let i: number = 0; i < COLUMNS; ++i) {
      const angle: number = 2 * Math.PI * i / COLUMNS;
      const wall: number = radius(Math.min(i, COLUMNS - i));
      positions.push(wall * Math.cos(angle), 0.05 * row, wall * Math.sin(angle));
      if (row === 8) continue;
      const [a, b]: [number, number] = [row * COLUMNS + i, row * COLUMNS + (i + 1) % COLUMNS];
      indices.push(a, a + COLUMNS, b, b, a + COLUMNS, b + COLUMNS);
    }
  return { positions, indices };
}

/** The convex outline of the grooved tube: a chord from one edge of the groove to the other. */
function outline(steps: number): number {
  const step: number = 2 * Math.PI / COLUMNS;
  return steps < 2 ? 0.1 * Math.cos(2 * step) / Math.cos(steps * step) : 0.1;
}

test.each([0.012, 0.02])("cloth over a groove of %f m may stand off by the depth of the groove and no more", (depth: number): void => {
  const { positions, indices } = tube((steps) => 0.1 - depth * Math.max(0, 1 - steps / 2));
  const grooved: IAutoMovieModelProducts["wearer"] = {
    positions, indices, joints: {
      leftUpperLeg: { x: 0, y: 0.1, z: -0.05 }, rightUpperLeg: { x: 0, y: 0.1, z: 0.05 },
      leftUpperArm: { x: 0, y: 0.3, z: -0.05 }, rightUpperArm: { x: 0, y: 0.3, z: 0.05 },
    },
  };
  const round: IAutoMovieGarmentStretchSet.IPart = { bounds: [
    { type: "beyond", from: HIPS, to: ["leftUpperArm", "rightUpperArm"], share: 0 },
    { type: "before", from: HIPS, to: ["leftUpperArm", "rightUpperArm"], share: 1 },
  ] };
  /** The share of the skin that a cloth 1 mm outside the outline leaves bare, lifted further over the groove. */
  function bare(lift: number): number {
    const cloth = tube((steps) => outline(steps) + 0.001 + (steps < 2 ? lift : 0));
    const { required, uncovered, unresolved, reason } = measureDressingCoverage(
      grooved, positions, [{ ...layer, indices: cloth.indices }], [cloth.positions],
      { standoff: { minimum: 0.0005, maximum: 0.005 }, regions: [{ name: "round", by: ["panel"], parts: [round] }] },
    ).regions[0]!;
    assert.equal(reason, null);
    return (uncovered + unresolved) / required;
  }
  // The floor lies deeper under the cloth than the standoff, so only the bridge covers it.
  assert.ok(outline(0) - (0.1 - depth) > 0.005);
  assert.ok(bare(0) < 1e-6, `${bare(0)}`);
  assert.ok(bare(0.01) > 0.01, `${bare(0.01)}`);
});
