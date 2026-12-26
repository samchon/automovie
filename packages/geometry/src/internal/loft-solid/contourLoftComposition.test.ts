import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createSignedMeshQuery } from "../mesh-signed-query/createSignedMeshQuery";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolid } from "./ILoftSolid";
import { contourLoftComposition } from "./contourLoftComposition";
import { prepareLoftSolid } from "./prepareLoftSolid";

/** A ball of radius 10 around a place on the x axis. */
function ball(x: number, detail: number = 1.5): ILoftSolid {
  return prepareLoftSolid({
    detail,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = Math.PI * i / 8;
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const turn: number = Math.PI * j / 8;
        const wide: number = 10 * Math.sin(level);
        return [x + wide * Math.cos(turn), -10 * Math.cos(level), wide * Math.sin(turn)];
      });
    }),
    start: [x, -10, 0],
    end: [x, 10, 0],
  });
}

/** The place of a part that is reflected across x = 0. */
const REFLECTED: ILoftFrame = { axes: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] };

const part = (name: string, solid: ILoftSolid, frame: ILoftFrame | null = null): ILoftComposition.IPart =>
  ({ type: "part", name, solid, frame, root: 0 });

test("contours straight and tapered rings with one projection per face in each search", (): void => {
  let references: number = 0;
  let reads: number = 0;
  for (const slope of [0, 0.25]) {
    for (const detail of [0.25, 0.125]) {
      const solid = prepareLoftSolid({
        detail, start: [0, -2.5, 0], end: [0, 2.5, 0],
        rows: Array.from({ length: 9 }, (_, i) => {
          const y: number = (i - 4) / 2;
          const r: number = 1 - slope * y;
          return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => [
            r * cosBinary64(j * Math.PI / 6), y, r * sinBinary64(j * Math.PI / 6),
          ]);
        }),
      });
      const seen = new Uint32Array(solid.triangles.length / 3);
      let searches: number = 0;
      let visits: number = 0;
      let projected: number = 0;
      let repeated: number = 0;
      let coordinates: number = 0;
      let readPoints: number = 0;
      const coefficients = new Proxy(solid.triangleCoeffs!, {
        get(target, key): unknown {
          if (typeof key === "string") {
            const index: number = Number(key);
            if (index % 16 === 0) {
              const face: number = index / 16;
              ++visits;
              if (seen[face] === searches) ++repeated;
              seen[face] = searches;
            }
            if (index % 16 === 12) ++projected;
          }
          return Reflect.get(target, key, target);
        },
      });
      const positions = new Proxy(solid.positions, {
        get(target, key): unknown {
          if (typeof key === "string" && Number.isInteger(Number(key))) ++coordinates;
          return Reflect.get(target, key, target);
        },
      });
      const measured: ILoftSolid = {
        ...solid,
        get positions(): Float64Array { ++readPoints; return positions; },
        get triangleCoeffs(): Float64Array { ++searches; return coefficients; },
      };
      const mesh = contourLoftComposition(part("shell", measured));
      references += readPoints;
      reads += coordinates;
      const direct = contourLoftComposition(part("shell", { ...solid, triangleCoeffs: undefined }));
      assert.deepEqual(mesh, direct);
      assert.equal(repeated, 0);
      assert.ok(projected > 0 && projected < visits);
      assert.ok(visits < searches * seen.length);
      const query = createSignedMeshQuery({
        positions: [...mesh.positions], normals: null, uvs: null, indices: [...mesh.indices], skin: null,
      }, { boundary: "closed" });
      assert.ok(query([0, 0, 0]).signedDistance < 0);
      assert.ok(query([2, 0, 0]).signedDistance > 0);
    }
  }
  // Four fixed contours before retaining the winning quotient, including
  // the winding and the nine coordinates needed for each surface reading.
  assert.ok(references <= 113_819 && reads <= 4_325_352, JSON.stringify({ references, reads }));
});

test("a symmetric composition keeps each half on its own side of the plane, however narrow its crease", () => {
  let readings: number = 0;
  let needed: number = 0;
  // The balls meet in a circle of the radius sqrt(100 - x * x), from 6 down to 2.
  for (const x of [8, 9, 9.5, 9.8]) {
    const source: ILoftSolid = ball(x);
    const solid: ILoftSolid = {
      ...source,
      get charts(): Float64Array { ++readings; return source.charts; },
    };
    const mesh: ILoftMesh = contourLoftComposition({
      type: "union", radius: 0.2, children: [part("ball", solid), part("ball.right", solid, REFLECTED)],
    }, true);
    const half: number = mesh.positions.length / 2;
    for (let i = 0; i < half; i += 3) {
      assert.ok(mesh.positions[i]! > 0, `vertex ${i / 3} of ${x} lies at ${mesh.positions[i]}`);
      assert.equal(mesh.positions[half + i], -mesh.positions[i]!);
      assert.equal(mesh.positions[half + i + 1], mesh.positions[i + 1]);
      assert.equal(mesh.positions[half + i + 2], mesh.positions[i + 2]);
    }
    // The faces across the plane keep their winding, so the closed mesh has one inside.
    const query = createSignedMeshQuery({
      positions: [...mesh.positions], normals: null, uvs: null, indices: [...mesh.indices], skin: null,
    }, { boundary: "closed" });
    assert.ok(query([x, 0, 0]).signedDistance < -1, `right lobe interior at x=${x}`);
    assert.ok(query([-x, 0, 0]).signedDistance < -1, `left lobe interior at x=${x}`);
    assert.ok(query([0, 0, 0]).signedDistance < 0, `bridge interior at x=${x}`);
    assert.ok(query([0, 20, 0]).signedDistance > 5, `exterior above bridge at x=${x}`);
    // Verify single connected outward component, Euler chi = 2, simple manifold edges,
    // nondegenerate faces, positive signed volume, and mirrored part provenance.
    const vertCount: number = mesh.positions.length / 3;
    const faceCount: number = mesh.indices.length / 3;
    const directed: Map<string, number> = new Map();
    const undirected: Set<string> = new Set();
    const parent: Int32Array = Int32Array.from({ length: vertCount }, (_, v) => v);
    const find = (v: number): number => {
      while (parent[v] !== v) {
        parent[v] = parent[parent[v]!]!;
        v = parent[v]!;
      }
      return v;
    };
    let volume6: number = 0;
    for (let i: number = 0; i < mesh.indices.length; i += 3) {
      const a: number = mesh.indices[i]!;
      const b: number = mesh.indices[i + 1]!;
      const c: number = mesh.indices[i + 2]!;
      const ax: number = mesh.positions[3 * a]!;
      const ay: number = mesh.positions[3 * a + 1]!;
      const az: number = mesh.positions[3 * a + 2]!;
      const bx: number = mesh.positions[3 * b]!;
      const by: number = mesh.positions[3 * b + 1]!;
      const bz: number = mesh.positions[3 * b + 2]!;
      const cx: number = mesh.positions[3 * c]!;
      const cy: number = mesh.positions[3 * c + 1]!;
      const cz: number = mesh.positions[3 * c + 2]!;
      const ux: number = bx - ax;
      const uy: number = by - ay;
      const uz: number = bz - az;
      const vx: number = cx - ax;
      const vy: number = cy - ay;
      const vz: number = cz - az;
      const area2: number = Math.hypot(
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      );
      assert.ok(area2 > 0, `degenerate face ${i / 3} on x=${x}`);
      volume6 +=
        ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx);
      for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
        const key: string = `${u},${v}`;
        directed.set(key, (directed.get(key) ?? 0) + 1);
        undirected.add(u < v ? `${u},${v}` : `${v},${u}`);
        const ru: number = find(u);
        const rv: number = find(v);
        if (ru !== rv) parent[ru] = rv;
      }
    }
    assert.ok(volume6 > 0, `positive signed volume for x=${x}`);
    for (const [edge, times] of directed) {
      const [u, v] = edge.split(",");
      assert.equal(times, 1, `edge ${edge} appeared ${times} times on x=${x}`);
      assert.equal(directed.get(`${v},${u}`), 1, `edge ${edge} missing opposite twin on x=${x}`);
    }
    const roots: Set<number> = new Set();
    for (let v: number = 0; v < vertCount; ++v) roots.add(find(v));
    assert.equal(roots.size, 1, `single connected component on x=${x}`);
    assert.equal(vertCount - undirected.size + faceCount, 2, `Euler chi = 2 on x=${x}`);
    const halfVerts: number = vertCount / 2;
    for (let v: number = 0; v < halfVerts; ++v) {
      const ownName: string = mesh.parts[mesh.owners[v]!]!;
      const twinName: string = mesh.parts[mesh.owners[halfVerts + v]!]!;
      assert.equal(twinName, ownName === "ball" ? "ball.right" : "ball");
    }
    assert.deepEqual(mesh.charts.subarray(vertCount), mesh.charts.subarray(0, vertCount));
    needed += halfVerts;
  }
  assert.ok(readings <= needed, JSON.stringify({ readings, needed }));
});

test("a symmetric composition on one part finds the opposite chart without reading normals again", (): void => {
  const solid: ILoftSolid = ball(0);
  let writingCharts: boolean = false;
  let extra: number = 0;
  const measured: ILoftSolid = {
    ...solid,
    get charts(): Float64Array { writingCharts = true; return solid.charts; },
    get normals(): Float64Array {
      if (writingCharts) ++extra;
      return solid.normals;
    },
  };
  const mesh: ILoftMesh = contourLoftComposition(part("shell", measured), true);
  const half: number = mesh.owners.length / 2;
  assert.ok(half > 0);
  assert.deepEqual(mesh.owners.subarray(half), mesh.owners.subarray(0, half));
  assert.notDeepEqual(mesh.charts.subarray(2 * half), mesh.charts.subarray(0, 2 * half));
  assert.equal(extra, 0);
});

test("no face lies turned over where cells of very different sizes meet, and the crease stays", () => {
  // A coarse ball and a fine one cross in a circle on the plane x = 0.
  const mesh: ILoftMesh = contourLoftComposition({
    type: "union",
    radius: 0,
    children: [part("coarse", ball(-6, 3)), part("fine", ball(6, 0.4))],
  });
  assert.deepEqual(mesh.turned, { count: 0, at: null });
  const edges: Map<string, number> = new Map();
  for (let i = 0; i < mesh.indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [mesh.indices[i + k]!, mesh.indices[i + (k + 1) % 3]!];
      edges.set(`${a},${b}`, (edges.get(`${a},${b}`) ?? 0) + 1);
    }
  for (const [edge, times] of edges) {
    const [a, b] = edge.split(",");
    assert.equal(times, 1, `edge ${edge} appeared ${times} times`);
    assert.equal(edges.get(`${b},${a}`), 1, `edge ${edge} is open or non-manifold`);
  }
  // The circle has the radius 8, and both balls reach it.
  let least: number = Infinity;
  for (let i = 0; i < mesh.positions.length; i += 3)
    if (Math.abs(mesh.positions[i]!) < 0.4)
      least = Math.min(
        least,
        Math.hypot(mesh.positions[i + 1]!, mesh.positions[i + 2]!),
      );
  assert.ok(Math.abs(least - 8) < 0.4, `the crease lies at ${least}`);
});
