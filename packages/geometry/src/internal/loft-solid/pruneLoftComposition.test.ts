import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { assert, describe, expect, it } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolid } from "./ILoftSolid";
import { boundLoftSolid } from "./boundLoftSolid";
import { crossLoftSolid } from "./crossLoftSolid";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
import { windLoftSolid } from "./windLoftSolid";

function ball([x, y, z]: AutoMovieVector3Tuple, radius: number, detail: number): ILoftSolid {
  return prepareLoftSolid({
    detail,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = Math.PI * i / 8;
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const turn: number = Math.PI * j / 8;
        const wide: number = radius * Math.sin(level);
        return [x + wide * Math.cos(turn), y - radius * Math.cos(level), z + wide * Math.sin(turn)];
      });
    }),
    start: [x, y - radius, z],
    end: [x, y + radius, z],
  });
}

/** The place of a part that is reflected across x = 0. */
const REFLECTED: ILoftFrame = { axes: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] };

const part = (name: string, solid: ILoftSolid, frame: ILoftFrame | null = null): ILoftComposition.IPart =>
  ({ type: "part", name, solid, frame, root: 0 });

/** Rounding of a distance that is read from coordinates below 32 by fewer than 64 operations. */
const ROUNDING: number = 64 * 32 * Number.EPSILON / 2;

/** Two blended bodies beside the midline, their reflections and a cutter. */
const figure = (): ILoftComposition => {
  const [trunk, limb, cut] = [ball([4, 0, 0], 10, 1.5), ball([14, 3, 1], 5, 0.8), ball([2, 0, 11], 4, 0.6)];
  return {
    type: "difference", radius: 0.4, children: [
      {
        type: "union", radius: 1.2,
        children: [part("trunk", trunk), part("trunk.right", trunk, REFLECTED), part("limb", limb), part("limb.right", limb, REFLECTED)],
      },
      part("cut", cut),
    ],
  };
};

describe("pruneLoftComposition", () => {
  it("reads the same as the whole composition within the limit, also where it prunes twice", () => {
    const tree: ILoftComposition = figure();
    let [near, outside, inside] = [0, 0, 0];
    for (let x = -21; x <= 21; x += 3)
      for (let y = -12; y <= 12; y += 3)
        for (let z = -12; z <= 15; z += 3) {
          const wide: ILoftComposition | null = pruneLoftComposition(tree, x, y, z, 3, 3);
          const narrow: ILoftComposition | null = wide && pruneLoftComposition(wide, x + 0.4, y - 0.3, z + 0.2, 1, 2);
          for (const [dx, dy, dz] of [[0, 0, 0], [0.9, -0.6, 0.4], [0.1, 0.3, 0.8]] as const) {
            const at: AutoMovieVector3Tuple = [x + dx, y + dy, z + dz];
            const whole: ILoftComposition.IReading = readLoftComposition(tree, ...at)!;
            const reading: ILoftComposition.IReading | null = narrow && readLoftComposition(narrow, ...at, 2);
            if (Math.abs(whole.distance) < 2) {
              near++;
              expect(Math.abs((reading?.distance ?? Infinity) - whole.distance)).toBeLessThanOrEqual(ROUNDING);
              expect(reading?.parts.map((entry) => entry.part.name).sort()).toEqual(
                whole.parts.map((entry) => entry.part.name).sort(),
              );
            } else if (whole.distance > 0) {
              outside++;
              expect(reading?.distance ?? Infinity).toBeGreaterThanOrEqual(2 - ROUNDING);
            } else {
              inside++;
              expect(reading?.distance).toBeLessThanOrEqual(-2 + ROUNDING);
            }
          }
        }
    expect(Math.min(near, outside, inside)).toBeGreaterThan(0);
  });

  it("leaves only the triangles around the place to search", () => {
    const tree: ILoftComposition = figure();
    // The limb's surface passes here, and the trunk is five away.
    const at: AutoMovieVector3Tuple = [17.5, 5.5, 3.5];
    const kept: ILoftComposition = pruneLoftComposition(tree, ...at, 0.2, 0.2)!;
    assert(kept.type === "part" && kept.root !== null);
    expect(kept.name).toBe("limb");
    // The spread, the limit and the round of both joins above it, and what the skin stands off its triangles.
    const { solid, root } = kept;
    const reach: number = 0.2 + 0.2 + 0.4 + 1.2 + solid.rise;
    const isNear = (node: number): boolean => boundLoftSolid(solid, node, ...at) < reach * reach;
    // Both halves of what is left are in reach, so no smaller root would do.
    const [first, second] = [solid.nodes[2 * root]!, solid.nodes[2 * root + 1]!];
    expect(second < 0 || (isNear(first) && isNear(second))).toBe(true);
    const below = (node: number): number[] => (solid.nodes[2 * node + 1]! < 0 ? [node]
      : [node, ...below(solid.nodes[2 * node]!), ...below(solid.nodes[2 * node + 1]!)]);
    const left: ReadonlySet<number> = new Set(below(root));
    expect(below(0).filter((node) => solid.nodes[2 * node + 1]! < 0 && isNear(node) && !left.has(node))).toEqual([]);
  });

  it("drops a place outside and keeps one body where the place is all inside", () => {
    const tree: ILoftComposition = figure();
    expect(pruneLoftComposition(tree, 0, 30, 0, 2, 2)).toBeNull();
    // The cutter takes this place away.
    expect(pruneLoftComposition(tree, 2, 0, 11, 0.2, 0.2)).toBeNull();
    const deep: ILoftComposition = pruneLoftComposition(tree, 4, 0, 0, 0.5, 0.5)!;
    expect(deep).toMatchObject({ type: "part", name: "trunk", root: null });
    expect(readLoftComposition(deep, 4, 0, 0)!.distance).toBe(-Infinity);
  });

  it("counts the passages of a segment, also through vertices and along edges", () => {
    const solid: ILoftSolid = ball([0, 0, 0], 10, 1.5);
    const p: Float64Array = solid.positions;
    const inner: ILoftComposition.IPart = { ...part("ball", solid), middle: { x: 0, y: 0, z: 0, turns: 1 } };
    const outer: ILoftComposition.IPart = { ...part("ball", solid), middle: { x: 0, y: 9.9, z: 9.9, turns: 0 } };
    for (let v = 0; v < p.length; v += 3) {
      const [x, y, z] = [p[v]!, p[v + 1]!, p[v + 2]!];
      // The segments run through a vertex, and along the meridian of the sketches.
      for (const scale of [0.4, 0.99, 1.01]) {
        const at: AutoMovieVector3Tuple = [scale * x, scale * y, scale * z];
        const turns: number = scale < 1 ? 1 : 0;
        expect(windLoftSolid(inner, ...at)).toBe(turns);
        expect(windLoftSolid(outer, ...at)).toBe(turns);
        expect(windLoftSolid(part("ball", solid), ...at)).toBe(turns);
      }
    }
  });

  it("keeps parallel slab boundary crossings on both BVH and leaf-list paths and caps materialized leaf lists", () => {
    const solid: ILoftSolid = ball([0, 0, 0], 10, 1.5);
    const leaves: number[] = [];
    for (let node: number = 0; node < solid.nodes.length / 2; ++node)
      if (solid.nodes[2 * node + 1]! < 0) leaves.push(node);
    const allLeaves: Int32Array = Int32Array.from(leaves);
    // Test segments parallel to Y (dy === +0) and subnormal dy whose fy lies on a leaf's minY < maxY.
    let checkedInterior: number = 0;
    for (let i: number = 0; i < leaves.length; ++i) {
      const k6: number = 6 * leaves[i]!;
      const minY: number = solid.bounds[k6 + 1]!;
      const maxY: number = solid.bounds[k6 + 4]!;
      if (!(minY < maxY)) continue;
      const cz: number = 0.5 * (solid.bounds[k6 + 2]! + solid.bounds[k6 + 5]!);
      const byBvh: number = crossLoftSolid(solid, 0, 0, minY, cz, 20, minY, cz);
      const byLeaves: number = crossLoftSolid(solid, 0, 0, minY, cz, 20, minY, cz, allLeaves);
      expect(byLeaves).toBe(byBvh);
      if (minY * minY + cz * cz < 80) {
        expect(byBvh).toBe(1);
        expect(byLeaves).toBe(1);
        // Subnormal dy (1 / dy === Infinity) must not clip out crossings.
        const subDy: number = Number.MIN_VALUE;
        expect(crossLoftSolid(solid, 0, 0, minY, cz, 20, minY + subDy, cz)).toBe(1);
        expect(crossLoftSolid(solid, 0, 0, minY, cz, 20, minY + subDy, cz, allLeaves)).toBe(1);
        ++checkedInterior;
      }
    }
    expect(checkedInterior).toBeGreaterThan(0);
    // Wide upper-octree prunes touching > 16 leaves must omit materialized leaf lists.
    const wide: ILoftComposition | null = pruneLoftComposition(part("ball", solid), 0, 0, 0, 20, 20);
    assert(wide !== null && wide.type === "part");
    expect(wide.leaves).toBeUndefined();
  });
});
