import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendTennisStrip } from "./appendTennisStrip";
import { createTennisStripMesh } from "./createTennisStripMesh";
import type { ITennisStripMesh } from "./ITennisStripMesh";

type Vec = [number, number, number];

function vertex(mesh: ITennisStripMesh, i: number | undefined): Vec {
  assert(i !== undefined, "vertex index");
  const [x, y, z] = mesh.positions.slice(3 * i, 3 * i + 3);
  assert(x !== undefined && y !== undefined && z !== undefined, `vertex ${i}`);
  return [x, y, z];
}

function corners(mesh: ITennisStripMesh, t: number): [Vec, Vec, Vec] {
  return [vertex(mesh, mesh.indices[3 * t]), vertex(mesh, mesh.indices[3 * t + 1]), vertex(mesh, mesh.indices[3 * t + 2])];
}

function normal(mesh: ITennisStripMesh, t: number): Vec {
  const [a, b, c] = corners(mesh, t);
  const u: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v: Vec = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("appendTennisStrip", (): void => {
  test("sets four corners a width across the path and a depth along Z at every point", (): void => {
    const mesh = createTennisStripMesh();
    appendTennisStrip(mesh, [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }], 0.02, 0.004, 0.1);
    assert.equal(mesh.positions.length, 3 * 4 * 3);
    for (let p: number = 0; p < 3; ++p) {
      const corners: Vec[] = [0, 1, 2, 3].map((k: number): Vec => vertex(mesh, 4 * p + k));
      for (const c of corners) near(c[0], 0.5 * p, `point ${p} along`);
      const expected: Vec[] = [[0, -0.01, 0.098], [0, 0.01, 0.098], [0, 0.01, 0.102], [0, -0.01, 0.102]];
      for (const [k, [, y, z]] of expected.entries()) {
        const c: Vec | undefined = corners[k];
        assert(c !== undefined, `point ${p} corner ${k}`);
        near(c[1], y, `point ${p} corner ${k} across`);
        near(c[2], z, `point ${p} corner ${k} depth`);
      }
    }
  });

  test("sets a corner's section square to the chord of its neighbours", (): void => {
    const mesh = createTennisStripMesh();
    // A right-angle bend: the middle section lies square to the diagonal from the first point to the last.
    appendTennisStrip(mesh, [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }], 0.02, 0.004);
    const [a, b] = [vertex(mesh, 4), vertex(mesh, 5)];
    near(a[0] - 1, 0.01 / Math.SQRT2, "across x");
    near(a[1], -0.01 / Math.SQRT2, "across y");
    near(b[0] - 1, -0.01 / Math.SQRT2, "across x");
    near(b[1], 0.01 / Math.SQRT2, "across y");
  });

  test("closes the strip: every edge is shared by two triangles wound opposite ways", (): void => {
    const mesh = createTennisStripMesh();
    appendTennisStrip(mesh, [{ x: 0, y: 0 }, { x: 0.3, y: 0.1 }, { x: 0.6, y: 0.1 }, { x: 0.9, y: 0 }], 0.02, 0.004);
    // Four sides on three sections and two capping quads.
    assert.equal(mesh.indices.length, 3 * (2 * 4 * 3 + 2 * 2));
    const edges: Map<string, number> = new Map();
    for (let t: number = 0; t < mesh.indices.length / 3; ++t)
      for (let k: number = 0; k < 3; ++k) {
        const key: string = `${mesh.indices[3 * t + k]}>${mesh.indices[3 * t + ((k + 1) % 3)]}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    for (const [key, count] of edges) {
      assert.equal(count, 1, `edge ${key} once`);
      const [from, to] = key.split(">");
      assert.equal(edges.get(`${to}>${from}`), 1, `edge ${key} reversed once`);
    }
  });

  test("winds every face outward, the caps facing back along the path and on past its end", (): void => {
    const mesh = createTennisStripMesh();
    appendTennisStrip(mesh, [{ x: 0, y: 0 }, { x: 1, y: 0 }], 0.02, 0.004, 0.5);
    const triangles: number = mesh.indices.length / 3;
    for (let t: number = 0; t < triangles - 4; ++t) {
      const n: Vec = normal(mesh, t);
      const [a, b, c] = corners(mesh, t);
      const out: Vec = [0, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3 - 0.5];
      assert(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0, `side triangle ${t} outward`);
      near(n[0], 0, `side triangle ${t} parallel to the path`);
    }
    for (const t of [triangles - 4, triangles - 3]) assert(normal(mesh, t)[0] < 0, `start cap ${t} faces back`);
    for (const t of [triangles - 2, triangles - 1]) assert(normal(mesh, t)[0] > 0, `end cap ${t} faces on`);
  });

  test("appends after what the mesh holds, indexing its own vertices", (): void => {
    const mesh = createTennisStripMesh();
    appendTennisStrip(mesh, [{ x: 0, y: 0 }, { x: 1, y: 0 }], 0.02, 0.004);
    const [positions, indices] = [mesh.positions.length, mesh.indices.length];
    appendTennisStrip(mesh, [{ x: 0, y: 1 }, { x: 1, y: 1 }], 0.02, 0.004);
    assert.equal(mesh.positions.length, 2 * positions);
    assert.deepEqual(
      mesh.indices.slice(indices),
      mesh.indices.slice(0, indices).map((i: number): number => i + positions / 3),
    );
  });
});
