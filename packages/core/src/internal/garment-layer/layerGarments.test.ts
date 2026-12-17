import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentWearer,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { layerGarments } from "./layerGarments";
import { markGarmentRegions } from "./markGarmentRegions";

/** Synthetic moduli of a light sheet. */
const fabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};

/** A tube of two panels of the given width, 0.2 high, its waist at 1. */
function tube(name: string, width: number): IAutoMovieGarmentStretchSet.ILayer {
  return {
    name,
    color: "#FF0000",
    garment: {
      name,
      density: fabric.density,
      spacing: 0.06,
      pieces: (["front", "back"] as const).map((id) => ({
        id,
        grain: { x: 0, y: 1 },
        placement: {
          translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
          turn: { y: id === "front" ? 0 : 180 },
        },
        runs: [
          { id: "waist", from: { x: width / 2, y: 0 }, allowance: 0, opening: "waist" },
          { id: "left", from: { x: -width / 2, y: 0 }, allowance: 0 },
          { id: "hem", from: { x: -width / 2, y: -0.2 }, allowance: 0, opening: "hem" },
          { id: "right", from: { x: width / 2, y: -0.2 }, allowance: 0 },
        ],
      })),
      seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
        id: a!,
        a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
        b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
      })),
      holds: [{ opening: "waist" }],
    },
    support: { at: { x: 0, y: 1, z: 0 }, fabric, clearance: 0.002, stretch: 0.05 },
  };
}

/** A closed upright prism with joints that span 0.2 of its height. */
const post: IAutoMovieGarmentWearer = (() => {
  const positions: number[] = [];
  const indices: number[] = [];
  const levels: readonly number[] = [0.7, 0.8, 0.85, 0.9, 0.95, 1, 1.2];
  const [sides, rings] = [12, levels.length];
  for (let i: number = 0; i < sides; ++i) {
    const angle: number = 2 * Math.PI * i / sides;
    for (const y of levels) positions.push(0.06 * Math.cos(angle), y, -0.06 * Math.sin(angle));
    const [a, b] = [rings * i, rings * ((i + 1) % sides)];
    for (let j: number = 0; j < rings - 1; ++j)
      indices.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1);
    indices.push(rings * sides, b, a, rings * sides + 1, a + rings - 1, b + rings - 1);
  }
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  return {
    positions,
    indices,
    joints: {
      leftUpperLeg: { x: 0.05, y: 0.85, z: 0 },
      rightUpperLeg: { x: -0.05, y: 0.85, z: 0 },
      leftUpperArm: { x: 0.1, y: 1.05, z: 0.02 },
      rightUpperArm: { x: -0.1, y: 1.05, z: 0.02 },
      leftLowerLeg: { x: 0.05, y: 0.75, z: 0 },
      rightLowerLeg: { x: -0.05, y: 0.75, z: 0 },
    },
  };
})();

const belt: IAutoMovieGarmentStretchSet.IRegion = {
  name: "belt",
  by: ["inner"],
  parts: [{
    frame: { axis: "hips", unit: "hips", midline: "hips" },
    bounds: [
      { type: "above", height: { leg: 0.1 } },
      { type: "below", height: { torso: 0.45 } },
    ],
  }],
};

function fitted(set: IAutoMovieGarmentStretchSet): IAutoMovieGarmentStretchFit {
  const result = layerGarments(post, set);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("layerGarments", () => {
  it("measures regions from the joints in shares of the body", () => {
    const wearer: IAutoMovieGarmentWearer = {
      ...post, positions: [0, 0.9, 0, 0, 0.83, 0, 0.04, 0.95, 0.01, 9, 9, 9], accepts: (i) => i < 3,
    };
    const regions: IAutoMovieGarmentStretchSet.IRegion[] = [belt, {
      name: "chest",
      by: [],
      parts: [{
        frame: { axis: "shoulders", unit: "hips", midline: "torso" },
        bounds: [{ type: "within", width: 0.5 }],
      }],
    }];
    const marks = markGarmentRegions(wearer, regions, () => assert.fail())!;
    const expected = [[0.04, -0.03, -0.01, -0.2], [0.025, 0.025, -0.015, -0.2]];
    for (const [i, mark] of marks.entries())
      for (const [j, depth] of mark.entries()) assert.ok(nclose(depth, expected[i]![j]!, 1e-12));
  });

  it("keeps each garment clear of the one below and carries both with the skin", () => {
    const fit = fitted({
      layers: [tube("inner", 0.23), tube("outer", 0.26)],
      coverage: {
        regions: [belt, { ...belt, name: "sleeve", by: ["absent"] }],
        standoff: { minimum: 0.0005, maximum: 0.02 },
      },
    });
    const [inner, outer] = fit.layers;
    assert.deepEqual([inner!.color.r, inner!.color.g], [1, 0]);
    const at = (p: Float64Array, i: number): [number, number, number] =>
      [p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!];
    let least: number = Infinity;
    for (let i: number = 0; i < outer!.positions.length / 3; ++i)
      for (let j: number = 0; j < inner!.indices.length; j += 3)
        least = Math.min(least, closestPointOnTriangle(
          ...at(outer!.positions, i),
          ...at(inner!.positions, inner!.indices[j]!),
          ...at(inner!.positions, inner!.indices[j + 1]!),
          ...at(inner!.positions, inner!.indices[j + 2]!),
          new Float64Array(3)));
    assert.ok(Math.sqrt(least) >= fabric.thickness, `${Math.sqrt(least)}`);

    const buffers = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    const moved = Array.from(post.positions, (value, i) => i % 3 === 0 ? value + 1 : value);
    const report = fit.update(moved, buffers);
    for (const [i, { positions }] of fit.layers.entries())
      for (const [j, value] of positions.entries())
        assert.ok(nclose(buffers[i]![j]!, j % 3 === 0 ? value + 1 : value, 1e-6));
    const [covered, missing] = report.regions;
    assert.ok(covered!.success, JSON.stringify(covered));
    // Twelve flat sides between the two levels of the belt.
    assert.ok(covered!.required > 0 && covered!.required < 2 * Math.PI * 0.06 * 0.1);
    assert.equal(missing!.success, false);
    assert.equal(typeof missing!.reason, "string");
    assert.equal(report.success, false);
    assert.throws(() => fit.update(moved.slice(3), buffers), RangeError);
  });

  it("reports every refusal before it settles anything", () => {
    const layer = tube("inner", 0.2);
    const result = layerGarments({ ...post, joints: {} }, {
      layers: [{ ...layer, color: "red" }, { ...layer, garment: { ...layer.garment, pieces: [] } }],
      coverage: { regions: [belt], standoff: { minimum: 1, maximum: 0 } },
    });
    assert.ok(!result.success);
    const axes = result.errors.map(({ axis }) => axis);
    for (const axis of ["coverage.standoff", "layers[1].name", "layers[0].color", "joints.leftUpperLeg"])
      assert.ok(axes.includes(axis), `${axis} in ${axes}`);
  });
});
