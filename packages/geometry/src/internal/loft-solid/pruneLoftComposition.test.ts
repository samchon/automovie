import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { assert, describe, expect, it } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { boundLoftSolid } from "./boundLoftSolid";
import { contourLoftComposition } from "./contourLoftComposition";
import { crossLoftSolid } from "./crossLoftSolid";
import { measureLoftFold } from "./measureLoftFold";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { nearestLoftTrianglePacket } from "./nearestLoftTrianglePacket";
import { prepareLoftNodeSlabs } from "./prepareLoftNodeSlabs";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { prepareLoftTriangleCoeffs } from "./prepareLoftTriangleCoeffs";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { sumLoftSolidAngles } from "./sumLoftSolidAngles";
import { sumTriangleDipoles } from "./sumTriangleDipoles";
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
  for (const n of [8, 16])
    it(`keeps pending winding nodes during nested traversals at resolution ${n}`, () => {
      const solid = ball([0, 0, 0], 1, 1 / n);
      const reference = sumLoftSolidAngles(solid, 0, 0, 0);
      const read = (nested: boolean) => {
        let reads = 0;
        const nodes = new Proxy(solid.nodes, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/.test(key) && ++reads === 3 && nested)
              assert.equal(sumLoftSolidAngles(solid, 0, 0, 0), reference);
            return Reflect.get(target, key, target);
          },
        });
        const angle = sumLoftSolidAngles({ ...solid, nodes }, 0, 0, 0);
        assert.ok(reads > 3);
        return { angle, reads };
      };
      const cold = read(false);
      assert.deepEqual(read(true), cold);
      assert.deepEqual(read(false), cold);
    });

  it("keeps the curved surface beyond the triangle box in a limited reading", () => {
    const outline: readonly (readonly [number, number])[] = [
      [1, 0.4], [0.4, 1], [-0.4, 1], [-1, 0.4],
      [-1, -0.4], [-0.4, -1], [0.4, -1], [1, -0.4],
    ];
    const solid: ILoftSolid = prepareLoftSolid({
      detail: 0.085,
      start: [0, -2, 0],
      end: [0, 2, 0],
      rows: [-1, 0, 1].map((y) => outline.map(([x, z]): AutoMovieVector3Tuple => [x, y, z])),
    });
    const tree: ILoftComposition.IPart = part("rounded", solid);
    // The two highest samples straddle x = 0. The surface between them
    // rises above both, so probes beyond the box can lie on either side.
    const p: Float64Array = solid.positions;
    let high: number = 0;
    for (let i: number = 3; i < p.length; i += 3)
      if (p[i + 2]! > p[high + 2]!) high = i;
    const limit: number = 0.001;
    for (const [offset, sign] of [[0.0011, -1], [0.004, 1]] as const) {
      const at: AutoMovieVector3Tuple = [0, p[high + 1]!, p[high + 2]! + offset];
      expect(boundLoftSolid(solid, 0, ...at)).toBeGreaterThan(limit * limit);
      const whole: ILoftComposition.IReading = readLoftComposition(tree, ...at)!;
      expect(Math.sign(whole.distance)).toBe(sign);
      expect(whole.distance).toBeLessThan(limit);
      const kept: ILoftComposition = pruneLoftComposition(tree, ...at, 0, limit)!;
      for (const source of [tree, kept]) {
        const reading: ILoftComposition.IReading | null = readLoftComposition(source, ...at, limit);
        expect(reading?.distance).toBe(whole.distance);
        expect(reading?.parts[0]!.reading).toEqual(whole.parts[0]!.reading);
        if (whole.distance > 0)
          expect(readLoftComposition(source, ...at, whole.distance)).toBeNull();
      }
    }
    expect(readLoftComposition(tree, 0, p[high + 1]!, p[high + 2]! + solid.rise + limit * 2, limit)).toBeNull();
  });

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
    // The spread, and what the skin stands off its triangles. Between them lies as much as each join
    // asks of its children: its round beyond what is asked of it, or the diagonal of its coarsest later cell.
    const { solid, root } = kept;
    const cut: number = Math.max(0.2 + 0.4, Math.sqrt(3) * 0.6);
    const reach: number = 0.2 + Math.max(cut + 1.2, Math.sqrt(3) * 1.5) + solid.rise;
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
    // Construct an exact-zero slab plane (minCoord = 0, maxCoord = 1) per axis
    // so segment 0 -> +-Number.MIN_VALUE has genuine nonzero subnormal delta and
    // non-finite reciprocal (1 / d === +-Infinity) on every axis and both directions.
    for (let axis: number = 0; axis < 3; ++axis) {
      const a0: number = (axis + 1) % 3;
      const a1: number = (axis + 2) % 3;
      const p0: [number, number, number] = [0, 0, 0];
      const p1: [number, number, number] = [0, 0, 0];
      const p2: [number, number, number] = [0, 0, 0];
      p0[axis] = 0; p0[a0] = -2; p0[a1] = -2;
      p1[axis] = 0; p1[a0] = 4; p1[a1] = -2;
      p2[axis] = 0; p2[a0] = -2; p2[a1] = 4;
      const p3: [number, number, number] = [p0[0], p0[1], p0[2]];
      p3[axis] = 1;
      const slabSolid: ILoftSolid = {
        detail: 1,
        positions: Float64Array.from([...p0, ...p1, ...p2, ...p3]),
        normals: Float64Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
        charts: Float64Array.from([0, 0, 0, 0, 0, 0, 0, 0]),
        period: 0,
        rise: 0,
        triangles: Int32Array.from([0, 1, 2]),
        bounds: Float64Array.from([
          Math.min(p0[0], p1[0], p2[0], p3[0]),
          Math.min(p0[1], p1[1], p2[1], p3[1]),
          Math.min(p0[2], p1[2], p2[2], p3[2]),
          Math.max(p0[0], p1[0], p2[0], p3[0]),
          Math.max(p0[1], p1[1], p2[1], p3[1]),
          Math.max(p0[2], p1[2], p2[2], p3[2]),
        ]),
        nodes: Int32Array.from([0, -1]),
        dipoles: new Float64Array(7),
      };
      const slabLeaves: Int32Array = Int32Array.of(0);
      for (const delta of [Number.MIN_VALUE, -Number.MIN_VALUE]) {
        expect(delta).not.toBe(0);
        expect(Number.isFinite(1 / delta)).toBe(false);
        const start: [number, number, number] = [0, 0, 0];
        const end: [number, number, number] = [0, 0, 0];
        // Cross along a0 while moving from 0 to delta on the slab's zero-boundary axis.
        start[axis] = 0; start[a0] = -3; start[a1] = 0;
        end[axis] = delta; end[a0] = 3; end[a1] = 0;
        const bvhFwd: number = crossLoftSolid(slabSolid, 0, ...start, ...end);
        const listFwd: number = crossLoftSolid(slabSolid, 0, ...start, ...end, slabLeaves);
        expect(listFwd).toBe(bvhFwd);
        const bvhRev: number = crossLoftSolid(slabSolid, 0, ...end, ...start);
        const listRev: number = crossLoftSolid(slabSolid, 0, ...end, ...start, slabLeaves);
        expect(listRev).toBe(bvhRev);
        expect(bvhFwd + bvhRev).toBe(0);
        // Cross directly through the triangle along `axis` with subnormal offset on a0.
        const cStart: [number, number, number] = [0, 0, 0];
        const cEnd: [number, number, number] = [0, 0, 0];
        cStart[axis] = -1; cStart[a0] = 0; cStart[a1] = 0;
        cEnd[axis] = 1; cEnd[a0] = delta; cEnd[a1] = 0;
        const hitBvh: number = crossLoftSolid(slabSolid, 0, ...cStart, ...cEnd);
        const hitList: number = crossLoftSolid(slabSolid, 0, ...cStart, ...cEnd, slabLeaves);
        expect(Math.abs(hitBvh)).toBe(1);
        expect(hitList).toBe(hitBvh);
        expect(crossLoftSolid(slabSolid, 0, ...cEnd, ...cStart)).toBe(-hitBvh);
        expect(crossLoftSolid(slabSolid, 0, ...cEnd, ...cStart, slabLeaves)).toBe(-hitBvh);
      }
    }
    // Verify parallel slab crossings on the closed ball mesh too.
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
        ++checkedInterior;
      }
    }
    expect(checkedInterior).toBeGreaterThan(0);
    // Wide upper-octree prunes touching > 16 leaves must omit materialized leaf lists.
    const wide: ILoftComposition | null = pruneLoftComposition(part("ball", solid), 0, 0, 0, 20, 20);
    assert(wide !== null && wide.type === "part");
    expect(wide.leaves).toBeUndefined();
  });

  it("matches full readLoftSolid witness on equidistant triangles regardless of child AABB order", () => {
    // Two triangles at exact equal distance 1 from (0, 0, 0):
    // - Triangle 0 (first child): plane x = 1, AABB x in [1, 1], y in [-1, 1], z in [-1, 1] (dist^2 = 1).
    // - Triangle 1 (second child): plane x = -1, AABB x in [-1, -1], y in [0, 2], z in [-1, 1] (dist^2 = 1),
    //   shifted slightly farther on a probe at (0, -0.5, 0) where first has AABB dist^2 = 1 < second AABB dist^2 = 1.25.
    // At (0, 0, 0) both triangles are equidistant (dist^2 = 1); both BVH and leaf list must pick the exact same witness.
    const solid: ILoftSolid = {
      detail: 1,
      positions: Float64Array.from([
        1, -1, -1, 1, 1, -1, 1, 0, 1,
        -1, -1, -1, -1, 0, 1, -1, 1, -1,
      ]),
      normals: Float64Array.from([
        1, 0, 0, 1, 0, 0, 1, 0, 0,
        -1, 0, 0, -1, 0, 0, -1, 0, 0,
      ]),
      charts: new Float64Array(12),
      period: 0,
      rise: 0,
      triangles: Int32Array.from([0, 1, 2, 3, 4, 5]),
      bounds: Float64Array.from([
        -1, -1, -1, 1, 1, 1, // node 0 (root)
        1, -1, -1, 1, 1, 1, // node 1 (first child: closer AABB at y = -0.5)
        -1, -1, -1, -1, 1, 1, // node 2 (second child)
      ]),
      nodes: Int32Array.from([1, 2, 0, -1, 1, -1]),
      dipoles: new Float64Array(21),
    };
    const fullPart: ILoftComposition.IPart = {
      type: "part",
      name: "tie",
      solid,
      frame: null,
      root: 0,
      middle: { x: 0, y: 0, z: 0, turns: 0 },
    };
    const pruned: ILoftComposition | null = pruneLoftComposition(fullPart, 0, 0, 0, 2, 2);
    assert(pruned !== null && pruned.type === "part" && pruned.leaves !== undefined);
    // Test both equidistant center (0, 0, 0) and shifted points where first vs second AABB is closer,
    // plus fallback when querying outside cached reach.
    for (const [qx, qy, qz, lim] of [
      [0, 0, 0, 2],
      [0, 0.25, 0, 2],
      [0, -0.25, 0, 2],
      [0, 0, 0, 5], // exceeds pruned reach -> falls back to root BVH
    ] as const) {
      const ref = readLoftSolid(fullPart, qx, qy, qz, lim);
      const got = readLoftSolid(pruned, qx, qy, qz, lim);
      expect(got).toEqual(ref);
    }
    // Also verify exact weighted part provenance after nested, reflected pruning on `figure()`
    // right on the blend surface between `trunk` (+4,0,0 r=10) and `trunk.right` (-4,0,0 r=10).
    const tree: ILoftComposition = figure();
    const wide = pruneLoftComposition(tree, 0, 9, 0, 3, 3);
    const narrow = wide && pruneLoftComposition(wide, 0.2, 9.1, -0.1, 1, 2);
    assert(narrow !== null);
    const fullRead = readLoftComposition(tree, 0.2, 9.1, -0.1, 2);
    const prunedRead = readLoftComposition(narrow, 0.2, 9.1, -0.1, 2);
    assert(fullRead !== null && prunedRead !== null);
    expect(Math.abs(fullRead.distance)).toBeLessThan(2);
    expect(Math.abs(prunedRead.distance - fullRead.distance)).toBeLessThanOrEqual(ROUNDING);
    const weightsOf = (r: ILoftComposition.IReading): [string, number][] =>
      r.parts.map((e): [string, number] => [e.part.name, e.weight]).sort((a, b) => a[0].localeCompare(b[0]));
    const fullW = weightsOf(fullRead);
    const prunedW = weightsOf(prunedRead);
    expect(prunedW.map(([n]) => n)).toEqual(fullW.map(([n]) => n));
    for (let i: number = 0; i < fullW.length; ++i)
      expect(Math.abs(prunedW[i]![1] - fullW[i]![1])).toBeLessThanOrEqual(ROUNDING);
  });

  it("bounds BVH bound-reads and caps materialized leaf lists on synthetic 16/17/64/256-leaf trees", () => {
    /** Build a balanced binary BVH with `leafCount` single-triangle leaves at supplied leaf boxes. */
    function buildSyntheticSolid(
      leafBoxes: readonly (readonly [number, number, number, number, number, number])[],
    ): { solid: ILoftSolid; getBoundReads(): number; resetBoundReads(): void } {
      const n: number = leafBoxes.length;
      const positions: number[] = [];
      const normals: number[] = [];
      const triangles: number[] = [];
      for (let i: number = 0; i < n; ++i) {
        const [x0, y0, z0, x1, y1, z1] = leafBoxes[i]!;
        const v: number = 3 * i;
        positions.push(x0, y0, z0, x1, y0, z0, x0, y1, z1);
        normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1);
        triangles.push(v, v + 1, v + 2);
      }
      const nodeBounds: number[] = [];
      const nodes: number[] = [];
      function build(from: number, to: number): number {
        const id: number = nodes.length / 2;
        nodes.push(0, 0);
        nodeBounds.push(0, 0, 0, 0, 0, 0);
        if (to - from === 1) {
          nodes[2 * id] = from;
          nodes[2 * id + 1] = -1;
          const b = leafBoxes[from]!;
          for (let k: number = 0; k < 6; ++k) nodeBounds[6 * id + k] = b[k]!;
          return id;
        }
        const mid: number = (from + to) >> 1;
        const left: number = build(from, mid);
        const right: number = build(mid, to);
        nodes[2 * id] = left;
        nodes[2 * id + 1] = right;
        for (let k: number = 0; k < 3; ++k) {
          nodeBounds[6 * id + k] = Math.min(nodeBounds[6 * left + k]!, nodeBounds[6 * right + k]!);
          nodeBounds[6 * id + 3 + k] = Math.max(nodeBounds[6 * left + 3 + k]!, nodeBounds[6 * right + 3 + k]!);
        }
        return id;
      }
      build(0, n);
      const rawBounds: Float64Array = Float64Array.from(nodeBounds);
      let boundReads: number = 0;
      const solid: ILoftSolid = {
        detail: 1,
        positions: Float64Array.from(positions),
        normals: Float64Array.from(normals),
        charts: new Float64Array(2 * 3 * n),
        period: 0,
        rise: 0,
        triangles: Int32Array.from(triangles),
        bounds: rawBounds,
        nodes: Int32Array.from(nodes),
        dipoles: new Float64Array(7 * (nodes.length / 2)),
      };
      Object.defineProperty(solid, "bounds", {
        get(): Float64Array {
          ++boundReads;
          return rawBounds;
        },
        enumerable: true,
        configurable: true,
      });
      return {
        solid,
        getBoundReads: (): number => boundReads,
        resetBoundReads: (): void => {
          boundReads = 0;
        },
      };
    }

    // 1. Overlapping leaves at sizes 16, 17, 64, 256:
    //    - 16 leaves: materialized compact list of length 16.
    //    - 17, 64, 256 leaves: no materialized list or stale reach; bound reads <= 3 + 64 + 1 = 68.
    for (const count of [16, 17, 64, 256] as const) {
      const boxes: [number, number, number, number, number, number][] = Array.from(
        { length: count },
        (_, i): [number, number, number, number, number, number] => [
          0.01 * i, 0, 0, 0.01 * i + 0.1, 0.1, 0.1,
        ],
      );
      const { solid, getBoundReads, resetBoundReads } = buildSyntheticSolid(boxes);
      const input: ILoftComposition.IPart = {
        type: "part",
        name: `syn-${count}`,
        solid,
        frame: null,
        root: 0,
        middle: { x: 0, y: 0, z: 0, turns: 0 },
      };
      resetBoundReads();
      const pruned = pruneLoftComposition(input, 0, 0, 0, 5, 5);
      const reads: number = getBoundReads();
      assert(pruned !== null && pruned.type === "part");
      // Root split hits both children: <= 3 descent + 64 gather + 1 wind = 68 bound reads.
      expect(reads).toBeLessThanOrEqual(68);
      if (count <= 16) {
        expect(pruned.leaves?.length).toBe(16);
        expect(pruned.reach).toBe(10);
      } else {
        expect(pruned.leaves).toBeUndefined();
        expect(pruned.reach).toBeUndefined();
        expect(pruned.root).toBe(0);
      }
      // Nested prune must never attach a leaf list > 16 and must match full reading.
      const nested = pruneLoftComposition(pruned, 0, 0, 0, 4, 4);
      assert(nested !== null && nested.type === "part");
      if (nested.leaves !== undefined) expect(nested.leaves.length).toBeLessThanOrEqual(16);
      expect(readLoftSolid(nested, 0, 0, 0, 4)).toEqual(readLoftSolid(input, 0, 0, 0, 4));
    }

    // 2. Internal target subtree (16 leaves packed near x=100 inside a 256-leaf tree):
    //    descends 4 levels (<= 3 * 5 = 15 descent + 64 gather + 1 wind = 80 bound reads)
    //    and materializes exactly 16 leaves under the subtree LCA.
    const subtreeBoxes: [number, number, number, number, number, number][] = Array.from(
      { length: 256 },
      (_, i): [number, number, number, number, number, number] =>
        i >= 16 && i < 32
          ? [100 + 0.01 * (i - 16), 0, 0, 100.1 + 0.01 * (i - 16), 0.1, 0.1]
          : [-100 - i, 0, 0, -99.9 - i, 0.1, 0.1],
    );
    const sub = buildSyntheticSolid(subtreeBoxes);
    const subInput: ILoftComposition.IPart = {
      type: "part",
      name: "sub-16",
      solid: sub.solid,
      frame: null,
      root: 0,
      middle: { x: 100, y: 0, z: 0, turns: 0 },
    };
    sub.resetBoundReads();
    const subPruned = pruneLoftComposition(subInput, 100, 0, 0, 1, 1);
    const subReads: number = sub.getBoundReads();
    assert(subPruned !== null && subPruned.type === "part");
    expect(subPruned.root).not.toBe(0);
    expect(subPruned.leaves?.length).toBe(16);
    expect(subReads).toBeLessThanOrEqual(3 * 5 + 64 + 1);
    expect(readLoftSolid(subPruned, 100, 0, 0, 1)).toEqual(readLoftSolid(subInput, 100, 0, 0, 1));

    // 3. Sparse traversal (>64 visited nodes with <=16 true hits):
    //    spread 16 near leaves evenly across a 256-leaf tree (1 every 16 leaves)
    //    so every internal node near the top overlaps, exceeding the 64-step cap
    //    and falling back cleanly to compact LCA without retaining a leaf list.
    const sparseBoxes: [number, number, number, number, number, number][] = Array.from(
      { length: 256 },
      (_, i): [number, number, number, number, number, number] =>
        i % 16 === 0
          ? [0.01 * (i / 16), 0, 0, 0.01 * (i / 16) + 0.1, 0.1, 0.1]
          : [500 + i, 500, 500, 500.1 + i, 500.1, 500.1],
    );
    const sparse = buildSyntheticSolid(sparseBoxes);
    const sparseInput: ILoftComposition.IPart = {
      type: "part",
      name: "sparse-16",
      solid: sparse.solid,
      frame: null,
      root: 0,
      middle: { x: 0, y: 0, z: 0, turns: 0 },
    };
    sparse.resetBoundReads();
    const sparsePruned = pruneLoftComposition(sparseInput, 0, 0, 0, 1, 1);
    const sparseReads: number = sparse.getBoundReads();
    assert(sparsePruned !== null && sparsePruned.type === "part");
    expect(sparsePruned.leaves).toBeUndefined();
    expect(sparsePruned.reach).toBeUndefined();
    // Root descent (3) + bounded gather cap (64) + windLoftSolid/crossLoftSolid box checks (2) = 69.
    expect(sparseReads).toBeLessThanOrEqual(69);
    expect(readLoftSolid(sparsePruned, 0, 0, 0, 1)).toEqual(readLoftSolid(sparseInput, 0, 0, 0, 1));
  });

  it("precomputes triangle coefficients once with bit-identical reads, single winding on inside retries, and identical mirrored/creased meshes", () => {
    const solid: ILoftSolid = ball([4, 0, 0], 10, 1.5);
    assert(solid.triangleCoeffs !== undefined);
    expect(solid.triangleCoeffs.length).toBe((solid.triangles.length / 3) * 16);

    // 1. Bit-identical `readLoftSolid` parity with vs without precomputed `triangleCoeffs`.
    const { triangleCoeffs: _dropped, ...withoutCoeffs } = solid;
    const withPart: ILoftComposition.IPart = { type: "part", name: "b", solid, frame: null, root: 0 };
    const rawPart: ILoftComposition.IPart = { type: "part", name: "b", solid: withoutCoeffs, frame: null, root: 0 };
    for (const [qx, qy, qz, lim] of [
      [4, 0, 0, 1], // inside no-hit retry (limit=1 < radius=10)
      [14, 0, 0, 2], // on surface
      [11, 5, 2, 3], // near interior
      [16, 4, -3, 10], // exterior
      [4, 0, 0, Infinity],
    ] as const) {
      expect(readLoftSolid(withPart, qx, qy, qz, lim)).toEqual(readLoftSolid(rawPart, qx, qy, qz, lim));
    }

    // 2. Inside/no-hit retry evaluates winding at most once (carried into retry, not recomputed).
    let dipoleReads: number = 0;
    const rawDipoles: Float64Array = solid.dipoles;
    const trackedSolid: ILoftSolid = { ...solid };
    Object.defineProperty(trackedSolid, "dipoles", {
      get(): Float64Array {
        ++dipoleReads;
        return rawDipoles;
      },
      enumerable: true,
      configurable: true,
    });
    const inside = { solid: trackedSolid, root: 0 };
    const winding = new Float64Array(2);
    expect(readLoftSolid(inside, 4, 0, 0, 1, winding, true)).toBeNull();
    expect(winding[1]).toBe(-1);
    expect(winding[0]).toBeGreaterThan(0);
    dipoleReads = 0;
    expect(readLoftSolid(inside, 4, 0, 0, 1, undefined, true)).toBeNull();
    expect(dipoleReads).toBe(0);
    const retryRead = readLoftSolid(inside, 4, 0, 0, 1);
    assert(retryRead !== null && retryRead.distance < -8);
    expect(dipoleReads).toBeLessThanOrEqual(1);

    // 3. Bit-identical mirrored/creased `contourLoftComposition` output with vs without `triangleCoeffs`.
    // Preserve shared solid object identity across mirrored partner parts (required by `twins` lookup).
    const strippedSolids: Map<ILoftSolid, ILoftSolid> = new Map();
    const stripCoeffs = (node: ILoftComposition): ILoftComposition => {
      if (node.type !== "part") return { ...node, children: node.children.map(stripCoeffs) };
      let plain: ILoftSolid | undefined = strippedSolids.get(node.solid);
      if (plain === undefined) {
        const { triangleCoeffs: _c, ...rest } = node.solid;
        plain = rest;
        strippedSolids.set(node.solid, plain);
      }
      return { ...node, solid: plain };
    };
    const creased: ILoftComposition = {
      type: "union",
      radius: 0,
      children: [part("trunk", solid), part("trunk.right", solid, REFLECTED)],
    };
    const fastMesh = contourLoftComposition(creased, true);
    const slowMesh = contourLoftComposition(stripCoeffs(creased), true);
    expect(fastMesh.positions).toEqual(slowMesh.positions);
    expect(fastMesh.normals).toEqual(slowMesh.normals);
    expect(fastMesh.indices).toEqual(slowMesh.indices);
    expect(fastMesh.owners).toEqual(slowMesh.owners);
  });

  it("skips winding in measureLoftFold on rejected planar hits and matches signed readLoftSolid", () => {
    const solid: ILoftSolid = ball([0, 0, 0], 10, 2);
    // Count crossLoftSolid winds via solid.triangles reads: measureLoftFold reads
    // `solid.triangles` once on entry, nearestLoftTriangle uses `triangleCoeffs`,
    // and each crossLoftSolid call reads `solid.triangles` once.
    let triangleReads: number = 0;
    const rawTriangles: Int32Array = solid.triangles;
    const tracked: ILoftSolid = { ...solid };
    Object.defineProperty(tracked, "triangles", {
      get(): Int32Array {
        ++triangleReads;
        return rawTriangles;
      },
      enumerable: true,
      configurable: true,
    });
    // Convex vertex on a sphere: outer normal faces away from the solid -> ahead <= 0 -> 0 winds.
    const r: number = measureLoftFold(tracked, 0, 8);
    expect(r).toBe(8);
    expect(triangleReads).toBe(1);

    // Folded gutter bar: witness-first measureLoftFold matches reference signed readLoftSolid bit-for-bit.
    const round: [number, number][] = Array.from({ length: 13 }, (_, i): [number, number] => [
      3 * Math.cos((Math.PI * i) / 12),
      -3 * Math.sin((Math.PI * i) / 12),
    ]);
    const outline: [number, number][] = [
      ...round,
      [-6, 0],
      [-9, 0],
      [-12, 0],
      [-12, -6],
      [-12, -12],
      [0, -12],
      [12, -12],
      [12, -6],
      [12, 0],
      [9, 0],
      [6, 0],
    ];
    const gutter: ILoftSolid = prepareLoftSolid({
      detail: 1.5,
      rows: Array.from({ length: 7 }, (_, i) =>
        outline.map(([x, z]): AutoMovieVector3Tuple => [x, 4 * i, z]),
      ),
      start: [0, 0, -7],
      end: [0, 24, -7],
    });
    const refFold = (v: number, limit: number): number => {
      const o: number = 3 * v;
      const px: number = gutter.positions[o]!;
      const py: number = gutter.positions[o + 1]!;
      const pz: number = gutter.positions[o + 2]!;
      const nx: number = gutter.normals[o]!;
      const ny: number = gutter.normals[o + 1]!;
      const nz: number = gutter.normals[o + 2]!;
      const middle = {
        x: gutter.bounds[3]! + 1 + 0.13 * (gutter.bounds[3]! - gutter.bounds[0]! + 1),
        y: gutter.bounds[1]! + 0.37 * (gutter.bounds[4]! - gutter.bounds[1]! + 1),
        z: gutter.bounds[2]! + 0.29 * (gutter.bounds[5]! - gutter.bounds[2]! + 1),
        turns: 0,
      };
      const query = { solid: gutter, root: 0, middle } as const;
      let rad: number = limit;
      const apartFlat: number = cosBinary64(32 * DEG2RAD);
      const apartSame: number = cosBinary64(20 * DEG2RAD);
      for (let step: number = 0; step < 30; ++step) {
        const reading = readLoftSolid(query, px + rad * nx, py + rad * ny, pz + rad * nz, rad);
        if (!reading || reading.distance >= rad - gutter.rise) break;
        const [v0, v1, v2] = reading.vertices;
        const [s0, s1, s2] = reading.shares;
        const wx: number = s0 * gutter.positions[3 * v0]! + s1 * gutter.positions[3 * v1]! + s2 * gutter.positions[3 * v2]! - px;
        const wy: number = s0 * gutter.positions[3 * v0 + 1]! + s1 * gutter.positions[3 * v1 + 1]! + s2 * gutter.positions[3 * v2 + 1]! - py;
        const wz: number = s0 * gutter.positions[3 * v0 + 2]! + s1 * gutter.positions[3 * v1 + 2]! + s2 * gutter.positions[3 * v2 + 2]! - pz;
        const sq: number = wx * wx + wy * wy + wz * wz;
        const ah: number = wx * nx + wy * ny + wz * nz;
        if (ah <= 0) break;
        const next: number = sq / (2 * ah);
        if (next >= rad) break;
        const cos: number = 1 - sq / (2 * next * next);
        if (cos > (step ? apartSame : apartFlat)) break;
        rad = next;
      }
      return rad;
    };
    const vCount: number = gutter.positions.length / 3;
    for (let v: number = 0; v < vCount; v += 7) {
      expect(measureLoftFold(gutter, v, 8)).toBe(refFold(v, 8));
    }
  });

  it("culls sloped planar BVH nodes with zero triangle measures while preserving equal-distance ties", () => {
    // 1. Sloped planar leaf on x + y = 0 spanning AABB [0, -4, 0]..[4, 0, 4].
    // Query at (3.5, -0.5, 2) lies strictly INSIDE the AABB (aabbDist = 0) but
    // at perpendicular distance 3 / sqrt(2) ~= 2.1213 > limit = 1.0 from the plane.
    const planePos: Float64Array = Float64Array.from([
      0, 0, 0,
      4, -4, 0,
      0, 0, 4,
      4, -4, 4,
    ]);
    const planeNorm: Float64Array = Float64Array.from([
      Math.SQRT1_2, Math.SQRT1_2, 0,
      Math.SQRT1_2, Math.SQRT1_2, 0,
      Math.SQRT1_2, Math.SQRT1_2, 0,
      Math.SQRT1_2, Math.SQRT1_2, 0,
    ]);
    const planeTris: Int32Array = Int32Array.from([0, 1, 2, 1, 3, 2]);
    const planeNodes: Int32Array = Int32Array.from([0, -2]);
    const planeBounds: Float64Array = Float64Array.from([0, -4, 0, 4, 0, 4]);
    const planeDipoles: Float64Array = sumTriangleDipoles(planePos, planeTris, planeNodes);
    const rawCoeffs: Float64Array = prepareLoftTriangleCoeffs(planePos, planeTris);
    const planeSlabs: Float64Array | undefined = prepareLoftNodeSlabs(
      planePos,
      planeTris,
      planeNodes,
      planeBounds,
      planeDipoles,
    );
    assert(planeSlabs !== undefined);
    let coeffReads: number = 0;
    const countedCoeffs: Float64Array = new Proxy(rawCoeffs, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++coeffReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const slopedSolid: ILoftSolid = {
      detail: 1,
      positions: planePos,
      normals: planeNorm,
      charts: new Float64Array(8),
      period: 0,
      rise: 0,
      triangles: planeTris,
      bounds: planeBounds,
      nodes: planeNodes,
      dipoles: planeDipoles,
      triangleCoeffs: countedCoeffs,
      nodeSlabs: planeSlabs,
    };
    const hit: Float64Array = new Float64Array(3);
    expect(boundLoftSolid(slopedSolid, 0, 3.5, -0.5, 2)).toBe(0);
    expect(nearestLoftTriangle({ solid: slopedSolid, root: 0 }, 3.5, -0.5, 2, 1.0, hit)).toBe(-1);
    expect(coeffReads).toBe(0);

    // The slab alone gives 4.5 and the box alone gives 4. The projection
    // lies two units beyond the end of the patch, so the squared gap is 8.5.
    const part: ILoftComposition.IPart = {
      type: "part", solid: slopedSolid, root: 0, name: "plane", frame: null,
    };
    expect(nearestLoftTriangle(part, 3.5, -0.5, 6, 2.5, hit)).toBe(-1);
    const ids: Int32Array = new Int32Array(2);
    const distances: Float64Array = new Float64Array(2);
    nearestLoftTrianglePacket(
      part, [3.5, 0.5], [-0.5, -3.5], [6, -2], [2.5, 2.5], 2,
      ids, distances, new Float64Array(2), new Float64Array(2),
    );
    expect(Array.from(ids)).toEqual([-1, -1]);
    expect(coeffReads).toBe(0);
    expect(nearestLoftTriangle(part, 3.5, -0.5, 6, 3, hit)).toBe(1);
    expect(hit[0]).toBe(8.5);
    expect(coeffReads).toBeGreaterThan(0);
    coeffReads = 0;

    // Without oriented slabs, AABB-only traversal must measure the triangles inside the AABB.
    const { nodeSlabs: _noSlabs, ...unslabbbed } = slopedSolid;
    expect(nearestLoftTriangle({ solid: unslabbbed, root: 0 }, 3.5, -0.5, 2, 1.0, hit)).toBe(-1);
    expect(coeffReads).toBeGreaterThan(0);

    // 2. Equal-distance tie across two parallel sloped leaves (x + y = -2 and x + y = +2),
    // with higher triangle index k = 1 listed FIRST in child order: slab bound must visit
    // BOTH leaves and still return lowest index k = 0.
    const tiePos: Float64Array = Float64Array.from([
      // Tri 0 on x + y = -2
      -4, 2, 0,
      2, -4, 0,
      -4, 2, 4,
      // Tri 1 on x + y = +2
      -2, 4, 0,
      4, -2, 0,
      -2, 4, 4,
    ]);
    const tieTris: Int32Array = Int32Array.from([0, 1, 2, 3, 4, 5]);
    // Node 0: internal (first child = node 2 holding k=1, second child = node 1 holding k=0).
    const tieNodes: Int32Array = Int32Array.from([2, 1, 0, -1, 1, -1]);
    const tieBounds: Float64Array = Float64Array.from([
      -4, -4, 0, 4, 4, 4,
      -4, -4, 0, 2, 2, 4,
      -2, -2, 0, 4, 4, 4,
    ]);
    const tieDipoles: Float64Array = sumTriangleDipoles(tiePos, tieTris, tieNodes);
    const tieSolid: ILoftSolid = {
      detail: 1,
      positions: tiePos,
      normals: new Float64Array(18),
      charts: new Float64Array(12),
      period: 0,
      rise: 0,
      triangles: tieTris,
      bounds: tieBounds,
      nodes: tieNodes,
      dipoles: tieDipoles,
      triangleCoeffs: prepareLoftTriangleCoeffs(tiePos, tieTris),
      nodeSlabs: prepareLoftNodeSlabs(tiePos, tieTris, tieNodes, tieBounds, tieDipoles),
    };
    const tieHit: Float64Array = new Float64Array(3);
    const tieNearest: number = nearestLoftTriangle({ solid: tieSolid, root: 0 }, 0, 0, 2, Infinity, tieHit);
    expect(tieNearest).toBe(0);
    expect(Math.abs(tieHit[0]! - 2)).toBeLessThan(1e-12);

    // 3. Bit-identical readLoftSolid parity with vs without nodeSlabs on a curved lofted solid.
    const sphere: ILoftSolid = ball([4, 0, 0], 10, 2);
    const { nodeSlabs: _s, ...sphereNoSlabs } = sphere;
    for (const [qx, qy, qz, lim] of [
      [14, 0, 0, 2],
      [11, 5, 2, 3],
      [16, 4, -3, 10],
      [4, 0, 0, 1],
      [4, 0, 0, Infinity],
    ] as const) {
      expect(readLoftSolid({ solid: sphere, root: 0 }, qx, qy, qz, lim)).toEqual(
        readLoftSolid({ solid: sphereNoSlabs, root: 0 }, qx, qy, qz, lim),
      );
    }
  });

  it("reuses direct per-center winding evidence only on identical part and coordinates, never bound-only shortcuts", () => {
    const solid: ILoftSolid = ball([4, 0, 0], 10, 2);
    let dipoleReads: number = 0;
    const rawDipoles: Float64Array = solid.dipoles;
    const tracked: ILoftSolid = { ...solid };
    Object.defineProperty(tracked, "dipoles", {
      get(): Float64Array {
        ++dipoleReads;
        return rawDipoles;
      },
      enumerable: true,
      configurable: true,
    });
    const node: ILoftComposition.IPart = {
      type: "part",
      name: "tracked",
      solid: tracked,
      frame: null,
      root: 0,
    };
    // 1. Bound-only reject strictly outside root AABB must never record winding evidence.
    const farEvidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> = new Map();
    expect(readLoftComposition(node, 40, 0, 0, 1, farEvidence)).toBeNull();
    expect(farEvidence.size).toBe(0);
    expect(dipoleReads).toBe(0);

    // 2. Identical (center, part) evaluates winding once across read + prune.
    const evidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> = new Map();
    const reading = readLoftComposition(node, 11, 2, 0, 5, evidence);
    expect(reading).not.toBeNull();
    expect(dipoleReads).toBe(1);
    expect(evidence.has(node)).toBe(true);
    const pruned = pruneLoftComposition(node, 11, 2, 0, 2, 5, evidence);
    expect(pruned).not.toBeNull();
    expect(dipoleReads).toBe(1);
    const baseline = pruneLoftComposition(node, 11, 2, 0, 2, 5);
    expect(dipoleReads).toBe(2);
    assert(pruned?.type === "part" && baseline?.type === "part");
    expect(pruned.root).toBe(baseline.root);
    expect(pruned.leaves).toEqual(baseline.leaves);
    expect(pruned.reach).toBe(baseline.reach);
    expect(pruned.middle).toEqual(baseline.middle);

    // 3. Differing coordinates or differing part identity must not reuse cached winding.
    pruneLoftComposition(node, 11.25, 2, 0, 2, 5, evidence);
    expect(dipoleReads).toBe(3);
    const copyPart: ILoftComposition.IPart = { ...node };
    pruneLoftComposition(copyPart, 11, 2, 0, 2, 5, evidence);
    expect(dipoleReads).toBe(4);
  });

  it("carries proven hits across single-branch descent and fork gathering without retesting nodes", () => {
    // Skewed chain of 4 single-surviving branches ending in a fork of 2 hitting leaves.
    const positions: Float64Array = Float64Array.from([
      100, 0, 0, 101, 0, 0, 100, 1, 0,
      200, 0, 0, 201, 0, 0, 200, 1, 0,
      300, 0, 0, 301, 0, 0, 300, 1, 0,
      400, 0, 0, 401, 0, 0, 400, 1, 0,
      0, 0, 0, 0.05, 0, 0, 0, 0.05, 0,
      0.1, 0, 0, 0.15, 0, 0, 0.1, 0.05, 0,
    ]);
    const normals: Float64Array = new Float64Array(positions.length);
    for (let i: number = 2; i < normals.length; i += 3) normals[i] = 1;
    const triangles: Int32Array = Int32Array.from([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
    ]);
    const nodes: Int32Array = Int32Array.from([
      1, 2, 0, -1, 3, 4, 1, -1, 5, 6, 2, -1, 7, 8, 3, -1, 9, 10, 4, -1, 5, -1,
    ]);
    const rawBounds: Float64Array = Float64Array.from([
      0, 0, 0, 401, 1, 0,
      100, 0, 0, 101, 1, 0,
      0, 0, 0, 401, 1, 0,
      200, 0, 0, 201, 1, 0,
      0, 0, 0, 401, 1, 0,
      300, 0, 0, 301, 1, 0,
      0, 0, 0, 401, 1, 0,
      400, 0, 0, 401, 1, 0,
      0, 0, 0, 0.15, 0.05, 0,
      0, 0, 0, 0.05, 0.05, 0,
      0.1, 0, 0, 0.15, 0.05, 0,
    ]);
    let nodeChecks: number = 0;
    const countedBounds: Float64Array = new Proxy(rawBounds, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop) && Number(prop) % 6 === 0)
          ++nodeChecks;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const solid: ILoftSolid = {
      detail: 1,
      positions,
      normals,
      charts: new Float64Array(36),
      period: 0,
      rise: 0,
      triangles,
      bounds: countedBounds,
      nodes,
      dipoles: new Float64Array(7 * 11),
    };
    const input: ILoftComposition.IPart = {
      type: "part",
      name: "chain",
      solid,
      frame: null,
      root: 0,
      middle: { x: 0, y: 0, z: 0, turns: 0 },
    };
    // 1 needsLoftLength + 1 root + 8 descent children + 2 fork children = 12 bound reads at index % 6 === 0.
    // Old code retested 4 surviving chain nodes + 1 fork root + 2 fork children = 19 reads.
    const pruned = pruneLoftComposition(input, 0, 0, 0, 0.5, 0.5);
    assert(pruned !== null && pruned.type === "part");
    expect(pruned.root).toBe(8);
    expect(Array.from(pruned.leaves ?? [])).toEqual([9, 10]);
    expect(nodeChecks).toBeLessThanOrEqual(12);
    expect(readLoftSolid(pruned, 0, 0, 0, 0.5)).toEqual(readLoftSolid(input, 0, 0, 0, 0.5));

    // Positive control: both children miss -> returns null.
    nodeChecks = 0;
    expect(pruneLoftComposition(input, -50, -50, -50, 0.5, 0.5)).toBeNull();
    expect(nodeChecks).toBeLessThanOrEqual(3);
  });

  it("skips winding ray casts when dual empty spheres around middle and query overlap", () => {
    const raw: ILoftSolid = ball([0, 0, 0], 1, 0.25);
    let nodeReads: number = 0;
    const countedNodes: Int32Array = new Proxy(raw.nodes, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++nodeReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const solid: ILoftSolid = { ...raw, nodes: countedNodes };
    const root: ILoftComposition.IPart = part("ball", solid);

    // Center inside the ball at (-0.47, 0.03, -0.02): strictly inside root AABB [-1, 1]^3,
    // distance to sphere ~0.51 so middleClear ~0.50.
    const evidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> = new Map();
    const center = readLoftComposition(root, -0.47, 0.03, -0.02, 2, evidence);
    assert(center !== null && center.distance < 0);
    const pruned = pruneLoftComposition(root, -0.47, 0.03, -0.02, 1.8, 2, evidence);
    assert(pruned !== null && pruned.type === "part");
    expect(pruned.middleClear).toBeGreaterThan(0.45);
    expect(pruned.middleClear).toBeLessThan(0.55);

    const withoutClear: ILoftComposition.IPart = { ...pruned, middleClear: undefined };

    // Case 1: query (-0.79, 0.05, 0.01) inside ball & root AABB:
    // |q - middle| ~0.322 < middleClear (~0.50), while dist(q) ~0.19 < 0.322.
    // Single-ball |q - middle| < dist(q) fails, yet B(middle, middleClear) certifies turns with 0 ray casts.
    const baseline1 = readLoftSolid(root, -0.79, 0.05, 0.01, 2);
    assert(baseline1 !== null && baseline1.distance < 0);

    nodeReads = 0;
    const withDual1 = readLoftSolid(pruned, -0.79, 0.05, 0.01, 2);
    const dualReads1: number = nodeReads;

    nodeReads = 0;
    const noDual1 = readLoftSolid(withoutClear, -0.79, 0.05, 0.01, 2);
    const noDualReads1: number = nodeReads;

    expect(withDual1).toEqual(baseline1);
    expect(noDual1).toEqual(baseline1);
    expect(dualReads1).toBeLessThan(noDualReads1);

    // Case 2: query (0.29, -0.04, 0.03) inside ball & root AABB:
    // |q - middle| ~0.765 > middleClear (~0.50) AND > dist(q) (~0.69),
    // yet middleClear + dist(q) ~1.19 > 0.765 so the union of both open empty balls covers [middle, q].
    const baseline2 = readLoftSolid(root, 0.29, -0.04, 0.03, 2);
    assert(baseline2 !== null && baseline2.distance < 0);

    nodeReads = 0;
    const withDual2 = readLoftSolid(pruned, 0.29, -0.04, 0.03, 2);
    const dualReads2: number = nodeReads;

    nodeReads = 0;
    const noDual2 = readLoftSolid(withoutClear, 0.29, -0.04, 0.03, 2);
    const noDualReads2: number = nodeReads;

    expect(withDual2).toEqual(baseline2);
    expect(noDual2).toEqual(baseline2);
    expect(dualReads2).toBeLessThan(noDualReads2);

    // Negative control: query (0.85, 0.85, 0.02) is OUTSIDE the ball yet INSIDE root AABB [-1, 1]^3.
    // The segment [middle, q] crosses the sphere so dual empty spheres cannot overlap; ray cast must flip sign.
    const outsideBase = readLoftSolid(root, 0.85, 0.85, 0.02, 2);
    assert(outsideBase !== null && outsideBase.distance > 0);
    nodeReads = 0;
    const outsidePruned = readLoftSolid(pruned, 0.85, 0.85, 0.02, 2);
    const outsideReads: number = nodeReads;
    nodeReads = 0;
    const outsideNoClear = readLoftSolid(withoutClear, 0.85, 0.85, 0.02, 2);
    expect(outsidePruned).toEqual(outsideBase);
    expect(outsideNoClear).toEqual(outsideBase);
    expect(outsideReads).toBe(nodeReads);
  });
});
