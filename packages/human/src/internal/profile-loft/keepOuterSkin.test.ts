import { describe, expect, it } from "vitest";

import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";

/** Tetrahedra of given size and place. A negative size turns the faces inward. */
function tetrahedra(...pieces: [size: number, at: number][]): IHumanSurface {
  const positions: number[] = [];
  const indices: number[] = [];
  pieces.forEach(([size, at], i) => {
    const s: number = Math.abs(size);
    positions.push(at, 0, 0, at + s, 0, 0, at, s, 0, at, 0, s);
    const faces: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
    indices.push(...(size > 0 ? faces : faces.reverse()).map((v) => 4 * i + v));
  });
  const count: number = 4 * pieces.length;
  return {
    positions: Float64Array.from(positions), normals: Float64Array.from(positions, (_, i) => i),
    indices: Uint32Array.from(indices), owners: Int32Array.from({ length: count }, (_, v) => v),
    charts: Float64Array.from({ length: 2 * count }, (_, i) => i), parts: Array.from({ length: count }, (_, v) => `${v}`), notes: [],
  };
}

describe("keepOuterSkin", () => {
  it("drops crumbs and cavities and keeps every value of the body", () => {
    const surface: IHumanSurface = tetrahedra([0.1, 5], [2, 0], [-1, 0.1]);
    const kept: IHumanSurface = keepOuterSkin(surface);
    expect([...kept.positions]).toEqual([...surface.positions.slice(12, 24)]);
    expect([...kept.normals]).toEqual([...surface.normals.slice(12, 24)]);
    expect([...kept.charts]).toEqual([...surface.charts.slice(8, 16)]);
    expect([...kept.owners]).toEqual([4, 5, 6, 7]);
    expect([...kept.indices]).toEqual([...surface.indices.slice(12, 24)].map((v) => v - 4));
    expect(kept.parts).toBe(surface.parts);
    // The volume of a corner of 0.1 m is a sixth of a thousandth of a cubic metre.
    expect(kept.notes.map(({ detail }) => detail.split(" is left out")[0])).toEqual([
      "A loose piece of 4 triangles and 166666.667 cubic millimetres", "A cavity of 4 triangles and 166666666.667 cubic millimetres",
    ]);
  });

  it("returns a surface of one piece as it is", () => {
    const surface: IHumanSurface = tetrahedra([2, 0]);
    expect(keepOuterSkin(surface)).toBe(surface);
  });
});
