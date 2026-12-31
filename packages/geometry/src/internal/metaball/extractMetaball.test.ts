import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballFrontier } from "./IMetaballFrontier";
import type { IMetaballSupport } from "./IMetaballSupport";
import { extractMetaball } from "./extractMetaball";

describe("extractMetaball", (): void => {
  test("an edit inside one tile leaves its neighbours and their findings intact", () => {
    for (const count of [4, 8]) {
      const supports = (radius: number): IMetaballSupport[] =>
        Array.from({ length: count }, (_, i): IMetaballSupport => {
          const x: number = 4 * i;
          const r: number = i === 1 ? radius : 1;
          return {
            id: String(i), centre: [x, 0, 0],
            low: [x - r, -r, -r], high: [x + r, r, r],
            radius: r, strength: 8, derivative: -48 / r,
          };
        });
      const snapshots: IMetaballFrontier[] = [];
      for (const radius of [0.5, 0.4, 0.5, 0.5, 0.625, 0.5]) {
        const balls: IMetaballSupport[] = supports(radius);
        const tree = buildMeshQueryHierarchy(balls);
        const visited: number[][] = [];
        const prior: IMetaballFrontier | undefined = snapshots.at(-1);
        const result = extractMetaball(tree, balls, { spacing: 0.25 }, {
          previous: prior,
          onStore: (next) => { snapshots.push(next); },
          onTileEvaluated: (...tile) => { visited.push(tile); },
        });
        let cold: number = 0;
        const fresh = extractMetaball(tree, balls, { spacing: 0.25 }, {
          onTileEvaluated: () => { ++cold; },
        });
        assert.ok(fresh.success);
        assert.deepEqual(result, fresh);
        const checked = extractMetaball(tree, balls, { spacing: 0.25, maxDensityError: 6 }, {
          previous: snapshots.at(-1),
          onTileEvaluated: () => { assert.fail("Tolerance changes need no new tiles."); },
        });
        // Only the two smaller radii emit a face in a cell touching the peak.
        assert.equal(checked.success, radius === 0.625);
        if (!checked.success) assert.equal(checked.errors[0]!.value, 7);
        assert.deepEqual(checked.value, fresh.value);
        assert.ok(cold > 1);
        assert.ok(snapshots.at(-1) !== prior);
        // Grid starts at -1.25 on each axis. The edited support stays
        // within [2.75, 4.75] along x and [-1.25, 0.75] along y and z.
        if (prior) assert.deepEqual(visited, prior.supports[1]!.radius === radius ? [] : [[2, 0, 0]]);
      }
    }
  });

  test("edits beside retained tiles that share their vertices, and pieces that join, part, come and go, match a new extraction", () => {
    const ball = (id: string, x: number, y: number, r: number): IMetaballSupport => ({
      id, centre: [x, y, 0], low: [x - r, y - r, -r], high: [x + r, y + r, r], radius: r, strength: 8, derivative: -48 / r,
    });
    // The outer balls stay and fix the lattice. Its tiles are two wide and part at 5.75 and 7.75, and at -0.25 across.
    const [first, last]: [IMetaballSupport, IMetaballSupport] = [ball("a", 0, 0, 2), ball("z", 16, 0, 2)];
    const [left, bridge, right] = [ball("b", 6, 0, 1.5), ball("c", 8, 0, 1.5), ball("d", 10, 0, 1.5)];
    const states: IMetaballSupport[][] = [
      [left, right], [left, bridge, right],
      // The bridge runs on from the changed tiles into retained ones.
      [ball("b", 6, 0, 1.375), bridge, right], [ball("b", 6, 0.25, 1.375), bridge, right], [left, bridge, right],
      [left, right], [left], [], [left, right],
    ];
    const results: unknown[] = [];
    let prior: IMetaballFrontier | undefined;
    let shared: number = 0;
    for (const middle of states) {
      const balls: IMetaballSupport[] = [first, ...middle, last];
      const tree = buildMeshQueryHierarchy(balls);
      const visited: Set<number> = new Set();
      let cold: number = 0;
      const wide: number = prior ? Math.ceil(prior.size[0] / 8) : 0;
      const high: number = prior ? Math.ceil(prior.size[1] / 8) : 0;
      const stored: IMetaballFrontier[] = [];
      const result = extractMetaball(tree, balls, { spacing: 0.25 }, {
        previous: prior,
        onStore: (next) => { stored.push(next); },
        onTileEvaluated: (x, y, z) => { visited.add(x + wide * (y + high * z)); },
      });
      const fresh = extractMetaball(tree, balls, { spacing: 0.25 }, { onTileEvaluated: () => { ++cold; } });
      assert.ok(fresh.value !== null);
      assert.deepEqual(result, fresh);
      assert.equal(stored.length, 1);
      if (prior) {
        assert.ok(visited.size > 0 && visited.size < cold);
        const tiles = [...stored[0]!.tiles];
        const redrawn: Set<number> = new Set(
          tiles.filter(([index]) => visited.has(index)).flatMap(([, { vertices }]) => vertices.map(({ key }) => key)),
        );
        for (const [index, { vertices }] of tiles)
          if (!visited.has(index)) shared += vertices.filter(({ key }) => redrawn.has(key)).length;
      }
      prior = stored[0]!;
      results.push(result);
    }
    assert.ok(shared > 0);
    // Every return to an earlier drawing gives its first mesh again.
    for (const [again, once] of [[4, 1], [5, 0], [8, 0]] as const) assert.deepEqual(results[again], results[once]);
  });

  test("invalid spacing is a caller error before either empty-field or budget findings", (): void => {
    const ball: IMetaballSupport = {
      centre: [0, 0, 0],
      low: [-1, -1, -1],
      high: [1, 1, 1],
      radius: 1, strength: 8, derivative: -48,
    };
    for (const supports of [[], [ball]]) {
      const root = buildMeshQueryHierarchy(supports);
      for (const spacing of [0, -1])
        assert.throws(
          () => extractMetaball(root, supports, { spacing, maxCells: 0 }),
          { name: "RangeError", message: /spacing/ },
        );
      const refused = extractMetaball(root, supports, { spacing: 0.25, maxCells: 0 });
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]!.type, supports.length ? "budget" : "empty");
    }
  });

  test("skips interleaved duplicate centres after the hierarchy sorts another axis", (): void => {
    for (const count of [16, 64]) {
      let reads: number = 0;
      const balls: IMetaballSupport[] = Array.from(
        { length: count + 1 },
        (_: unknown, index: number): IMetaballSupport => {
          const x: number = index === count ? 10 : 0;
          const y: number = (index % 2) / 4;
          return {
            centre: [x, y, 0],
            low: [x - 1, y - 1, -1],
            high: [x + 1, y + 1, 1],
            radius: 1,
            derivative: -48,
            get strength(): number {
              ++reads;
              return 8;
            },
          };
        },
      );
      const result: ReturnType<typeof extractMetaball> = extractMetaball(
        buildMeshQueryHierarchy(balls), balls,
        { spacing: 0.25, maxEvaluations: 2 * balls.length },
      );
      assert.ok(!result.success);
      assert.match(result.errors[0]!.message, /interval subdivision/);
      assert.ok(reads >= 2 * count && reads <= 3 * balls.length);
    }
  });

  test("reports a hidden gap in a closed hollow and beside the outer surface", (): void => {
    const ball = (x: number, y: number, z: number): IMetaballSupport => ({
      centre: [x, y, z],
      low: [x - 0.8, y - 0.8, z - 0.8],
      high: [x + 0.8, y + 0.8, z + 0.8],
      radius: 0.8, strength: 30, derivative: -225,
    });
    const grid = (places: number[]): number[][] =>
      places.flatMap((x) => places.flatMap((y) => places.map((z) => [x, y, z])));
    /**
     * Three cells of one metre each way. A ball on each corner and one in the middle fill a cell, and
     * the cell without a middle ball is empty there though its eight corners are inside.
     */
    const hiddenIn = (...hollow: number[]): boolean => {
      const balls: IMetaballSupport[] = [
        ...grid([0.5, -0.5, -1.5, 1.5]),
        ...grid([-1, 0, 1]).filter((at) => at.join() !== hollow.join()),
      ].map(([x, y, z]) => ball(x!, y!, z!));
      const result = extractMetaball(buildMeshQueryHierarchy(balls), balls, { spacing: 1 });
      return !result.success && result.errors.some((error) => error.message.includes("hidden crossing"));
    };
    assert.equal(hiddenIn(0, 0, 0), true);
    // The same hollow in a cell beside the surface can be a crack from outside.
    for (const at of [[1, 0, 0], [0, -1, 0], [0, 0, 1], [1, 1, 1]])
      assert.equal(hiddenIn(...at), true, at.join());
    // With no hollow at all nothing stays open.
    assert.equal(hiddenIn(), false);
  });

  test("charges both peak queries but visits coincident kernels only once", (): void => {
    for (const count of [1, 12, 13, 64]) {
      let reads: number = 0;
      let derivatives: number = 0;
      const balls: IMetaballSupport[] = Array.from(
        { length: count },
        (): IMetaballSupport => ({
          centre: [0, 0, 0],
          low: [-1, -1, -1],
          high: [1, 1, 1],
          radius: 1,
          get strength(): number {
            ++reads;
            return 8;
          },
          get derivative(): number {
            ++derivatives;
            return -48;
          },
        }),
      );
      const root: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
        buildMeshQueryHierarchy(balls);
      for (const remaining of [-1, 0]) {
        reads = 0;
        derivatives = 0;
        const result: ReturnType<typeof extractMetaball> = extractMetaball(root, balls, {
          spacing: 0.25,
          maxEvaluations: 2 * count + remaining,
        });
        assert.ok(!result.success);
        assert.equal(result.errors[0]!.type, "budget");
        assert.match(result.errors[0]!.message, remaining ? /point sampling/ : /interval subdivision/);
        assert.equal(reads, count);
        assert.equal(derivatives, 0);
      }
    }
  });
});
