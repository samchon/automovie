import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { meshOf } from "./meshOf";
import { cutTetrahedralCell } from "./cutTetrahedralCell";

describe("cutTetrahedralCell", (): void => {
  test("orients every cut triangle outward across all 256 corner sign patterns", (): void => {
    const cornerPos = (c: number): readonly [number, number, number] => [
      c & 1,
      (c >> 1) & 1,
      (c >> 2) & 1,
    ];
    const edgeMid = (e: readonly [number, number]): readonly [number, number, number] => {
      const a = cornerPos(e[0]);
      const b = cornerPos(e[1]);
      return [0.5 * (a[0] + b[0]), 0.5 * (a[1] + b[1]), 0.5 * (a[2] + b[2])];
    };

    for (let mask: number = 0; mask < 256; ++mask) {
      const inside: boolean[] = Array.from({ length: 8 }, (_, k: number): boolean => ((mask >> k) & 1) === 1);
      let count: number = 0;
      cutTetrahedralCell(inside, (a, b, c): void => {
        ++count;
        // Every edge must lead from an inside corner to an outside corner.
        for (const e of [a, b, c]) {
          assert.equal(inside[e[0]], true);
          assert.equal(inside[e[1]], false);
        }
        // Triangle normal (b - a) x (c - a) must point toward the outside corner of each crossing edge.
        const p = edgeMid(a);
        const q = edgeMid(b);
        const r = edgeMid(c);
        const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
        const e2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const;
        const n = [
          e1[1] * e2[2] - e1[2] * e2[1],
          e1[2] * e2[0] - e1[0] * e2[2],
          e1[0] * e2[1] - e1[1] * e2[0],
        ] as const;
        const iPos = cornerPos(a[0]);
        const oPos = cornerPos(a[1]);
        const out = [oPos[0] - iPos[0], oPos[1] - iPos[1], oPos[2] - iPos[2]] as const;
        const dotOut: number = n[0] * out[0] + n[1] * out[1] + n[2] * out[2];
        assert.ok(dotOut > 0, `mask ${mask}: inward triangle (${dotOut})`);
      });
      if (mask === 0 || mask === 255) assert.equal(count, 0);
      else assert.ok(count > 0, `mask ${mask} produced no triangles`);
    }
  });

  test("closes watertightly with positive volume across a 2x2x2 grid around an interior point", (): void => {
    // Single interior grid vertex at (1, 1, 1) inside a 3x3x3 vertex grid (8 unit cells).
    const isInside = (x: number, y: number, z: number): boolean => x === 1 && y === 1 && z === 1;
    const vertMap: Map<string, number> = new Map();
    const positions: number[] = [];
    const indices: number[] = [];

    const edgeVertex = (
      cx: number,
      cy: number,
      cz: number,
      e: readonly [number, number],
    ): number => {
      const ax: number = cx + (e[0] & 1);
      const ay: number = cy + ((e[0] >> 1) & 1);
      const az: number = cz + ((e[0] >> 2) & 1);
      const bx: number = cx + (e[1] & 1);
      const by: number = cy + ((e[1] >> 1) & 1);
      const bz: number = cz + ((e[1] >> 2) & 1);
      const mx: number = ax + bx;
      const my: number = ay + by;
      const mz: number = az + bz;
      const key: string = `${mx},${my},${mz}`;
      let idx: number | undefined = vertMap.get(key);
      if (idx === undefined) {
        idx = positions.length / 3;
        positions.push(0.5 * mx, 0.5 * my, 0.5 * mz);
        vertMap.set(key, idx);
      }
      return idx;
    };

    for (let cx: number = 0; cx < 2; ++cx) {
      for (let cy: number = 0; cy < 2; ++cy) {
        for (let cz: number = 0; cz < 2; ++cz) {
          const flags: boolean[] = Array.from({ length: 8 }, (_, k: number): boolean =>
            isInside(cx + (k & 1), cy + ((k >> 1) & 1), cz + ((k >> 2) & 1)),
          );
          cutTetrahedralCell(flags, (a, b, c): void => {
            indices.push(
              edgeVertex(cx, cy, cz, a),
              edgeVertex(cx, cy, cz, b),
              edgeVertex(cx, cy, cz, c),
            );
          });
        }
      }
    }

    const topo = inspectMeshTopology(meshOf(positions, indices));
    assert.ok(topo.watertight && !topo.degenerate && !topo.nonManifoldEdges);
    // 24 incident Freudenthal tetrahedra (each volume 1/6) cut at edge midpoints (scale 1/2): 24 * (1/6) * (1/8) = 0.5.
    assert.ok(Math.abs(topo.volume - 0.5) <= 1e-12, `volume ${topo.volume}`);
  });
});
