import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentSlice } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { sliceGarments } from "./sliceGarments";

/** An upright square tube from Y 0 to 1, whose sides have their own copies of the corners. */
function tube(layer: string, half: number, shift: number = 0, sides: number = 4): IAutoMovieGarmentSlice.ISurface {
  const ring = [[-half, half], [half, half], [half, -half], [-half, -half]].map(([x, z]) => [x! + shift, z!]);
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < sides; ++i) {
    const [[ax, az], [bx, bz]] = [ring[i]!, ring[(i + 1) % 4]!];
    const base: number = positions.length / 3;
    positions.push(ax!, 0, az!, bx!, 0, bz!, bx!, 1, bz!, ax!, 1, az!);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { layer, positions, indices };
}

describe("sliceGarments", () => {
  it("draws one closed contour per tube and finds no crossing between separate layers", () => {
    const { height, layers, crossings } = sliceGarments({ height: 0.4, layers: [tube("body", 0.1), tube("shirt", 0.11), tube("coat", 0.13)] });
    assert.equal(height, 0.4);
    assert.deepEqual(layers.map(({ layer }) => layer), ["body", "shirt", "coat"]);
    assert.deepEqual(crossings, []);
    for (const [i, half] of [0.1, 0.11, 0.13].entries()) {
      assert.equal(layers[i]!.contours.length, 1);
      const { closed, points } = layers[i]!.contours[0]!;
      assert.ok(closed);
      for (let k: number = 0; k < points.length; k += 2)
        assert.ok(nclose(Math.max(Math.abs(points[k]!), Math.abs(points[k + 1]!)), half, 1e-12));
      for (const axis of [0, 1]) {
        const row = points.filter((_, k) => k % 2 === axis);
        assert.ok(nclose(Math.max(...row), half, 1e-12) && nclose(Math.min(...row), -half, 1e-12));
      }
    }
  });

  it("finds a planted crossing at its place, between the layers that cross alone", () => {
    const { crossings } = sliceGarments({ height: 0.4, layers: [tube("body", 0.1), tube("shirt", 0.12, 0.05), tube("coat", 0.2)] });
    assert.deepEqual(crossings.map(({ layers }) => layers), [["body", "shirt"], ["body", "shirt"]]);
    const [low, high] = [...crossings].sort((a, b) => a.z - b.z);
    assert.ok(nclose(low!.x, -0.07, 1e-9) && nclose(low!.z, -0.1, 1e-9), JSON.stringify(low));
    assert.ok(nclose(high!.x, -0.07, 1e-9) && nclose(high!.z, 0.1, 1e-9), JSON.stringify(high));
  });

  it("counts a contour through a corner of another once", () => {
    // The wall goes from inside the tube out through the corner between two of its sides.
    const wall: IAutoMovieGarmentSlice.ISurface = { layer: "wall",
      positions: [0, 0, 0, 0.2, 0, 0.2, 0.2, 1, 0.2, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3] };
    const { crossings } = sliceGarments({ height: 0.5, layers: [tube("body", 0.1), wall] });
    assert.equal(crossings.length, 1);
    assert.ok(nclose(crossings[0]!.x, 0.1, 1e-9) && nclose(crossings[0]!.z, 0.1, 1e-9));
  });

  it("leaves an open surface open and a missed one empty", () => {
    const { layers } = sliceGarments({ height: 0.5, layers: [tube("front", 0.1, 0, 3)] });
    assert.deepEqual(layers[0]!.contours.map(({ closed }) => closed), [false]);
    assert.deepEqual(sliceGarments({ height: 2, layers: [tube("body", 0.1)] }).layers, [{ layer: "body", contours: [] }]);
  });
});
