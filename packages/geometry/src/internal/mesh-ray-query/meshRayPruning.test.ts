import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieDetailedMeshRayCaster, IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createMeshRayCaster } from "./createMeshRayCaster";
import { createMeshRayRefitter } from "./createMeshRayRefitter";

/** Counts the leaf triangles a traversal visits: each one consults the exclusions first. */
class VisitCounter extends Set<number> {
  public visits: number = 0;
  public override has(ordinal: number): boolean {
    ++this.visits;
    return super.has(ordinal);
  }
}

/** Counts element reads of a coordinate array without changing them. */
function countedReads(values: number[]): { values: number[]; reads: () => number } {
  let reads: number = 0;
  const proxy: number[] = new Proxy(values, {
    get: (target: number[], key: string | symbol, receiver: unknown): unknown => {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  return { values: proxy, reads: (): number => reads };
}

function meshOf(positions: number[]): IAutoMovieMesh {
  return { positions, indices: null, normals: null, uvs: null, skin: null };
}

// Triangle side * i + j spans (i, j), (i + 0.5, j), (i, j + 0.5) in z = 0. Cells
// are one metre apart, so a vertical ray through (i + 0.1, j + 0.1) meets only it.
function grid(side: number): number[] {
  return Array.from({ length: side * side }, (_: unknown, t: number): number[] => {
    const i: number = Math.floor(t / side);
    const j: number = t % side;
    return [i, j, 0, i + 0.5, j, 0, i, j + 0.5, 0];
  }).flat();
}
const SIDE: number = 10;
const GRID: number[] = grid(SIDE);
// A leaf holds at most four triangles unless their centroids coincide.
const LEAF: number = 4;

/** The most leaf triangles any single-cell query visits on a side-by-side grid. */
function worstVisits(side: number): number {
  const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(grid(side)));
  const down: number[] = [0, 0, -1];
  let worst: number = 0;
  for (let t: number = 0; t < side * side; ++t) {
    const origin: number[] = [Math.floor(t / side) + 0.1, (t % side) + 0.1, 1];
    const nearest: VisitCounter = new VisitCounter();
    assert.equal(caster.nearestHit(origin, down, Infinity, 0, { excludedTriangles: nearest })?.triangle, t);
    const all: VisitCounter = new VisitCounter();
    assert.deepEqual(
      caster.allHits(origin, down, Infinity, 0, { excludedTriangles: all }).map((hit) => hit.triangle),
      [t],
    );
    const blocked: VisitCounter = new VisitCounter();
    assert.equal(caster.blocked(origin, down, Infinity, 0, { excludedTriangles: blocked }), true);
    assert.ok(blocked.visits <= nearest.visits, `blocked ${t}: ${blocked.visits} > ${nearest.visits}`);
    worst = Math.max(worst, nearest.visits, all.visits);
  }
  return worst;
}

describe("mesh ray pruning", (): void => {
  test("irrelevant triangles of a sparse grid add no work to a single-cell query", (): void => {
    // Sixteen times as many disjoint cells must not raise the worst visit count,
    // which a linear scan or a pruning loss would raise with the grid.
    const small: number = worstVisits(SIDE);
    assert.ok(small < SIDE * SIDE / 4, `worst visits ${small}`);
    assert.ok(worstVisits(4 * SIDE) <= small);
    const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(GRID));
    const down: number[] = [0, 0, -1];
    // A gap between cells misses; a ray outside the grid's box reaches no leaf.
    assert.equal(caster.nearest([0.7, 0.7, 1], down, Infinity), null);
    for (const origin of [[20, 20, 1], [-1, 5, 1]]) {
      const outside: VisitCounter = new VisitCounter();
      assert.equal(caster.nearest(origin, down, Infinity, 0, { excludedTriangles: outside }), null);
      assert.equal(outside.visits, 0);
    }
    // A travel interval ending above the plane prunes every box.
    const short: VisitCounter = new VisitCounter();
    assert.equal(caster.blocked([5.1, 5.1, 1], down, 0.5, 0, { excludedTriangles: short }), false);
    assert.equal(short.visits, 0);
  });

  test("a nearest query through 100 stacked layers visits one leaf in either direction", (): void => {
    // Layer z spans (0, 0, z), (1, 0, z), (0, 1, z) for z = 1..100; every layer
    // covers the ray, so only the travel bound can prune a box.
    const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(
      Array.from({ length: 100 }, (_: unknown, t: number): number[] =>
        [0, 0, t + 1, 1, 0, t + 1, 0, 1, t + 1]).flat(),
    ));
    for (const [origin, direction, triangle] of [
      [[0.25, 0.25, 0], [0, 0, 1], 0],
      [[0.25, 0.25, 101], [0, 0, -1], 99],
    ] as const) {
      for (const query of ["nearestHit", "nearestDetailed"] as const) {
        const visits: VisitCounter = new VisitCounter();
        const hit = caster[query](origin, direction, Infinity, 0, { excludedTriangles: visits });
        assert.equal(hit?.triangle, triangle);
        assert.ok(hit && nclose(hit.distance, 1, ulps(1, 4)));
        // Visiting the near child first finds the first layer in the first
        // leaf, and every other box then starts beyond the hit.
        assert.ok(visits.visits <= LEAF, `${query} along ${direction[2]}: ${visits.visits}`);
      }
      const all: VisitCounter = new VisitCounter();
      assert.equal(caster.allHits(origin, direction, Infinity, 0, { excludedTriangles: all }).length, 100);
      assert.equal(all.visits, 100);
    }
  });

  test("a linear caster answers every query as the indexed caster does, testing each face once", (): void => {
    // Sparse cells, plus a reversed duplicate of every cell and a tilted sheet
    // crossing them, so rays meet coincident ties and shared edges.
    const tilted: number[] = [0, 0, -1, 10, 0, 1, 0, 10, -1, 10, 0, 1, 10, 10, 1, 0, 10, -1];
    const duplicate: number[] = Array.from({ length: GRID.length / 9 }, (_: unknown, t: number): number[] =>
      [...GRID.slice(9 * t, 9 * t + 3), ...GRID.slice(9 * t + 6, 9 * t + 9), ...GRID.slice(9 * t + 3, 9 * t + 6)]).flat();
    const positions: number[] = [...GRID, ...duplicate, ...tilted];
    const triangles: number = positions.length / 9;
    const indexed: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(positions));
    const linear: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(positions), "linear");
    const front = { acceptTriangle: (_: number, frontFacing: boolean): boolean => frontFacing };
    let compared: number = 0;
    for (let s: number = 0; s < 300; ++s) {
      const origin: number[] = [((s * 37) % 100) / 10, ((s * 53) % 100) / 10, 3 + (s % 5)];
      // Every third ray aims at a cell corner or the midpoint of its edge.
      const aim: number[] = s % 3 === 0
        ? [Math.floor(s / 3) % SIDE + (s % 2) * 0.25, Math.floor(s / 30) % SIDE, 0]
        : [((s * 29) % 100) / 10, ((s * 41) % 100) / 10, 0];
      const direction: number[] = [aim[0]! - origin[0]!, aim[1]! - origin[1]!, -origin[2]!];
      for (const [maximum, minimum] of [[Infinity, 0], [origin[2]! + 0.5, 1]] as const)
        for (const options of [undefined, front, { excludedTriangles: new Set([s % triangles, 200]) }]) {
          const expected = indexed.allHits(origin, direction, maximum, minimum, options);
          compared += expected.length;
          assert.deepEqual(linear.allHits(origin, direction, maximum, minimum, options), expected);
          assert.deepEqual(linear.nearestDetailed(origin, direction, maximum, minimum, options),
            indexed.nearestDetailed(origin, direction, maximum, minimum, options));
          assert.deepEqual(linear.nearestHit(origin, direction, maximum, minimum, options)?.triangle,
            indexed.nearestHit(origin, direction, maximum, minimum, options)?.triangle);
          assert.equal(linear.blocked(origin, direction, maximum, minimum, options),
            indexed.blocked(origin, direction, maximum, minimum, options));
        }
    }
    assert.ok(compared > 500, `${compared} compared hits`);
    // One box holds every face: a ray inside it tests each face once, outside none.
    const inside: VisitCounter = new VisitCounter();
    linear.nearest([3.1, 4.1, 5], [0, 0, -1], Infinity, 0, { excludedTriangles: inside });
    assert.equal(inside.visits, triangles);
    const outside: VisitCounter = new VisitCounter();
    assert.equal(linear.nearest([30, 4.1, 5], [0, 0, -1], Infinity, 0, { excludedTriangles: outside }), null);
    assert.equal(outside.visits, 0);
  });

  test("queries never read the source positions again", (): void => {
    const counted = countedReads([...GRID]);
    const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(counted.values));
    const prepared: number = counted.reads();
    assert.ok(prepared >= GRID.length);
    const rays: number[][] = [[3.1, 4.1, 1], [9.1, 0.1, 1], [0.1, 9.1, 1], [3.1, 4.1, 1]];
    const first: (number | null)[] = rays.map((origin: number[]): number | null =>
      caster.nearestHit(origin, [0, 0, -1], Infinity)?.triangle ?? null);
    // Reversed and interleaved reads repeat the results without preparation.
    for (const origin of [...rays].reverse()) {
      caster.allHits(origin, [0, 0, -1], Infinity);
      caster.blocked(origin, [0, 0, -1], Infinity);
      caster.nearestDetailed(origin, [0, 0, -1], Infinity);
    }
    assert.deepEqual(
      rays.map((origin: number[]): number | null => caster.nearestHit(origin, [0, 0, -1], Infinity)?.triangle ?? null),
      first,
    );
    assert.deepEqual(first, [34, 90, 9, 34]);
    assert.equal(counted.reads(), prepared);
  });

  test("a refit reads only its own positions, at most once per corner for edges and once for boxes, and queries read none", (): void => {
    const initial = countedReads([...GRID]);
    const refit = createMeshRayRefitter(meshOf(initial.values));
    const built: number = initial.reads();
    const triangles: number = GRID.length / 9;
    // Lift every corner to z = x, so a vertical ray from z = 20 travels 20 - x.
    const lifted = countedReads(GRID.map((value: number, k: number): number =>
      k % 3 === 2 ? GRID[k - 2]! : value));
    const caster: IAutoMovieDetailedMeshRayCaster = refit(lifted.values);
    const read: number = lifted.reads();
    // Each corner coordinate feeds the edge table and the leaf box once.
    assert.ok(read >= GRID.length && read <= 2 * 9 * triangles, `refit reads ${read}`);
    const hit = caster.nearestHit([7.1, 2.1, 20], [0, 0, -1], Infinity);
    assert.equal(hit?.triangle, 72);
    assert.ok(hit && nclose(hit.distance, 12.9, ulps(20, 64)));
    caster.allHits([7.1, 2.1, 20], [0, 0, -1], Infinity);
    caster.blocked([7.1, 2.1, 20], [0, 0, -1], Infinity);
    assert.equal(lifted.reads(), read);
    assert.equal(initial.reads(), built);
  });
});
