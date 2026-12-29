import type { IAutoMovieMesh, IAutoMoviePartCage } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { transformMesh } from "../mesh-building/transformMesh";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { prepareCage } from "./prepareCage";

type Point = readonly [number, number, number];

/** Exterior faces of a connected union of cells. Adjacent cells never contribute an internal cap. */
function surface(cells: Point[], crease = false): IAutoMoviePartCage {
  const vertices: Record<string, Point> = {};
  const faces: Record<string, string[]> = {};
  const sharp: Record<string, readonly [string, string]> = {};
  const occupied = new Set(cells.map(String));
  for (const cell of cells)
    for (let i = 0; i < 3; ++i)
      for (const sign of [-1, 1]) {
        const neighbor = [...cell];
        neighbor[i]! += sign;
        if (occupied.has(String(neighbor))) continue;
        const loop: string[] = [];
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
          const p: [number, number, number] = [...cell];
          if (sign === 1) p[i]! += 1;
          p[(i + 1) % 3]! += u;
          p[(i + 2) % 3]! += v;
          const name = String(p);
          vertices[name] = [p[0] / 32, p[1] / 32, p[2] / 32];
          loop.push(name);
        }
        if (sign === -1) loop.reverse();
        faces[cell + "/" + i + "/" + sign] = loop;
        if (crease)
          for (const [j, a] of loop.entries()) {
            const b = loop[(j + 1) % 4]!;
            sharp[[a, b].sort(compareCodeUnits).join(":")] = [a, b];
          }
      }
  return { vertices, faces, sharp, deviation: 0.001, color: "#123456", roughness: 0.4 };
}

function draw(cage: IAutoMoviePartCage): IAutoMovieMesh {
  const issues = new ModelIssues();
  const result = prepareCage()(cage, issues, ["cages", "skin"]);
  assert.ok(result, JSON.stringify(issues.errors));
  return result;
}

function closed(mesh: IAutoMovieMesh, euler: number): void {
  const topology = inspectMeshTopology(mesh);
  assert.equal(topology.degenerate, 0);
  assert.equal(topology.boundaryEdges, 0);
  assert.equal(topology.nonManifoldEdges, 0);
  assert.ok(topology.watertight && topology.volume > 0);
  const vertices = new Set<string>();
  for (let i = 0; i < mesh.positions.length; i += 3)
    vertices.add(String(mesh.positions.slice(i, i + 3)));
  assert.equal(vertices.size - topology.triangles / 2, euler);
}

test("joins four limbs in one surface and covers every source patch under scale and mirror", () => {
  const cage = surface([
    [0, 0, 0], [0, 1, 0], [0, 2, 0], [0, 3, 0], [0, 4, 0],
    [-1, 1, 0], [1, 1, 0], [-1, 3, 0], [1, 3, 0],
  ]);
  const compiled = AutoMovieGeometryModel.assemblePart({
    id: "creature",
    root: {
      scale: 2, mirror: "x",
      part: {
        type: "assembly", base: "anchor", joins: {}, cages: { skin: cage },
        uses: { anchor: { part: {
          type: "leaf", ports: {},
          element: {
            shape: { type: "box", width: 0.01, height: 0.01, depth: 0.01 },
            weight: { type: "measured", kg: 1 }, opacity: 0, color: "#808080", roughness: 0.5,
          },
        } } },
      },
    },
  });
  assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
  const surfaces = compiled.value.scene.parts.filter((p) => p.geometry.type === "mesh" && p.geometry.mesh.faceRanges);
  assert.equal(surfaces.length, 1);
  const geometry = surfaces[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  const mesh = geometry.mesh;
  closed(mesh, 2);
  const { indices, normals, faceRanges } = mesh;
  assert.ok(indices && normals && faceRanges);
  const owners = new Set<string>();
  const roots = new Set<string>();
  const oriented = new Map<string, string>();
  let next = 0;
  for (const { first, count, face, corner } of faceRanges) {
    assert.equal(first, next);
    assert.ok(count > 0);
    assert.equal(corner, null);
    owners.add(face);
    next += count;
    const cell = face.split("/")[0]!;
    for (let t = first; t < next; ++t)
      for (let j = 0; j < 3; ++j) {
        const a = indices[t * 3 + j]!, b = indices[t * 3 + (j + 1) % 3]!;
        const reverse = b + ":" + a;
        const other = oriented.get(reverse);
        if (other === undefined) oriented.set(a + ":" + b, cell);
        else {
          oriented.delete(reverse);
          if (cell.startsWith("0,") === other.startsWith("0,")) continue;
          roots.add(cell.startsWith("0,") ? other : cell);
          // Both triangles share the same two normal indices, including across transitions.
          for (const id of [a, b]) {
            const [x, y, z] = normals.slice(3 * id, 3 * id + 3);
            assert.ok(Math.abs(x! * x! + y! * y! + z! * z! - 1) < 1e-12);
          }
        }
      }
  }
  assert.equal(next * 3, indices.length);
  assert.deepEqual(owners, new Set(Object.keys(cage.faces)));
  assert.equal(oriented.size, 0);
  assert.equal(roots.size, 4);
});

test("keeps an all-sharp cube exact, preserves range ownership and leaves one handle on a torus", () => {
  const cube = draw(surface([[0, 0, 0]], true));
  closed(cube, 2);
  assert.equal(cube.indices!.length, 36);
  assert.equal(cube.positions.length, 24 * 3);
  assert.equal(inspectMeshTopology(cube).volume, 1 / 32 ** 3);
  const moved = transformMesh(cube, { translation: { x: 1, y: 0, z: 0 } });
  assert.deepEqual(moved.faceRanges, cube.faceRanges);
  assert.notEqual(moved.faceRanges, cube.faceRanges);
  assert.notEqual(moved.faceRanges![0], cube.faceRanges![0]);
  const torus = draw(surface([
    [0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0],
    [2, 2, 0], [1, 2, 0], [0, 2, 0], [0, 1, 0],
  ]));
  closed(torus, 0);
});

test("keeps an open n-gon chart per corner and reports reversed, triple and crossing faces by key", () => {
  const vertices: Record<string, Point> = {};
  for (const [i, [x, y]] of ([[0, 0], [2, 2], [0, 2], [2, 0]] as const).entries()) {
    vertices["a" + i] = [x, y, 0];
    vertices["b" + i] = [x, y, 1];
  }
  const base = { vertices, deviation: 0.3 };
  const faces = {
    one: ["a0", "a1", "b1", "b0"],
    two: ["a1", "a2", "b2", "b1"],
    three: ["a2", "a3", "b3", "b2"],
  };
  const cap = draw({
    vertices: { a: [0, 0, 0], b: [1, 0, 0], c: [0, 1, 0] },
    faces: { cap: ["a", "b", "c"] }, deviation: 0.2,
  });
  assert.ok(inspectMeshTopology(cap).boundaryEdges > 0);
  assert.deepEqual(new Set(cap.faceRanges!.map((range) => range.corner)), new Set([0, 1, 2]));
  for (const [input, expected] of [
    [{ ...faces, two: [...faces.two].reverse() }, /reversed/],
    [{ ...faces, third: ["a1", "b1", "a3"] }, /3 incident/],
    [faces, /crosses/],
  ] as const) {
    const issues = new ModelIssues();
    assert.equal(prepareCage()({ ...base, faces: input }, issues, ["cages", "skin"]), null);
    assert.match(issues.errors[0]!.reason, expected);
    assert.deepEqual(issues.errors[0]!.segments.slice(0, 3), ["cages", "skin", "faces"]);
  }
});

test("rebuilds only the patches supported by an edit and agrees with a cold refinement", () => {
  const cage = surface(Array.from({ length: 8 }, (_, i): Point => [0, i, 0]));
  const update = prepareCage();
  const issues = new ModelIssues();
  const original = update(cage, issues, []);
  assert.ok(original);
  const changed: IAutoMoviePartCage = {
    ...cage, vertices: { ...cage.vertices, "0,0,0": [-0.01, 0, 0] },
  };
  const rebuilt = new Set<string>();
  const edited = update(changed, issues, [], (name) => rebuilt.add(name));
  assert.ok(edited, JSON.stringify(issues.errors));
  assert.deepEqual(edited, draw(changed));
  assert.notDeepEqual(edited.positions, original.positions);
  const support = new Set(Object.values(cage.faces).filter((v) => v.includes("0,0,0")).flat());
  assert.deepEqual(rebuilt, new Set(Object.keys(cage.faces).filter((name) =>
    cage.faces[name]!.some((id) => support.has(id)))));
  assert.ok(rebuilt.size < Object.keys(cage.faces).length);
});
