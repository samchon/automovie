import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMoviePartCage, IAutoMoviePartPort, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeChain,
  AutoMovieArchetypePart,
  AutoMovieArchetypePourVessel,
} from "../../index";
import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

function drawings({ compiler }: IPartFixture, id: string) {
  const ref = { type: "reference", target: "part-model", id } as const;
  const scene = requireArchetypeFixture(compiler.model.product(ref, { type: "scene" }));
  const reader = requireArchetypeFixture(compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }));
  return scene.parts.map(({ id: part }) => ({
    part,
    mesh: requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} })).mesh,
  }));
}

// A closed cap contributes two incidences on the same piece. A continuous root
// needs one on each side, oppositely directed, in the same physical partition.
function rootEdges(base: IAutoMovieMesh, branch: IAutoMovieMesh) {
  const mesh = AutoMovieGeometryMeshBuildingOperations.mergeMeshes([base, branch]);
  const { vertices } = AutoMovieGeometryMath.resolveMeshPhysicalVertices(mesh);
  const firstBranch = base.positions.length / 3;
  const edges = new Map<string, {
    branch: boolean;
    forward: boolean;
    normal: IAutoMovieVector3;
  }[]>();
  const point = (i: number) => ({
    x: mesh.positions[3 * i]!,
    y: mesh.positions[3 * i + 1]!,
    z: mesh.positions[3 * i + 2]!,
  });
  const indices = mesh.indices!;
  for (let i = 0; i < indices.length; i += 3) {
    const a = point(indices[i]!);
    const b = point(indices[i + 1]!);
    const c = point(indices[i + 2]!);
    const normal = AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.subtract(c, a));
    assert.ok(AutoMovieGeometryVector3.dot(normal, normal) > 0);
    for (let j = 0; j < 3; j++) {
      const from = vertices[indices[i + j]!]!;
      const to = vertices[indices[i + (j + 1) % 3]!]!;
      const key = Math.min(from, to) + "/" + Math.max(from, to);
      const uses = edges.get(key) ?? [];
      uses.push({ branch: indices[i]! >= firstBranch, forward: from < to, normal });
      edges.set(key, uses);
    }
  }
  let paired = 0;
  let worstDegrees: number | null = null;
  for (const uses of edges.values()) {
    if (uses.every((use) => use.branch === uses[0]!.branch)) continue;
    assert.equal(uses.length, 2, "non-manifold root");
    const [a, b] = uses;
    assert.notEqual(a!.forward, b!.forward, "reversed winding");
    const degrees = AutoMovieGeometryVector3.angleBetween(a!.normal, b!.normal) * 180 / Math.PI;
    worstDegrees = Math.max(worstDegrees ?? 0, degrees);
    paired++;
  }
  return { paired, worstDegrees };
}

test("a shared edge distinguishes a flat join, a crease and detached coincident vertices", () => {
  const face = (positions: number[], domain: string): IAutoMovieMesh => ({
    positions, indices: null, normals: null, uvs: null, skin: null,
    physicalVertices: { sources: [{ domain, id: 0, count: 4 }], vertices: [0, 1, 2] },
  });
  const base = face([0, 0, 0, 1, 0, 0, 0, 1, 0], "base");
  const side = (domain: string, y: number, z: number) => {
    const mesh = face([1, 0, 0, 0, 0, 0, 0, y, z], domain);
    mesh.physicalVertices!.vertices = [1, 0, 3];
    return rootEdges(base, mesh);
  };
  assert.deepEqual(side("base", -1, 0), { paired: 1, worstDegrees: 0 });
  assert.deepEqual(side("base", 0, 1), { paired: 1, worstDegrees: 90 });
  assert.deepEqual(side("other", -1, 0), { paired: 0, worstDegrees: null });
});

function port(x: number, y: number, reverse = false): IAutoMoviePartPort {
  return {
    accepts: "both",
    frame: { xyz: [x, y, 0], xyzw: reverse ? [0, 1, 0, 0] : [0, 0, 0, 1] },
  };
}

const roots = {
  a: port(0.05, 0.06), b: port(0.05, -0.06),
  c: port(-0.05, 0.06, true), d: port(-0.05, -0.06, true),
};

function bodyPlan(length: number, coat?: IAutoMoviePartCage) {
  const wood = {
    material: "wood", weight: { type: "density", kgPerM3: 1 },
    ...(coat ? { opacity: 0 } : {}),
  } as const;
  return AutoMovieArchetypeChain.bodyPlan({
    base: "trunk",
    ...(coat ? { cages: { coat } } : {}),
    body: AutoMovieArchetypePart.leaf({
      element: { shape: { type: "box", width: 0.1, height: 0.2, depth: 0.04 }, ...wood },
      ports: roots,
    }),
    limb: {
      part: AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: length, height: 0.03, depth: 0.03 }, ...wood },
        ports: { root: port(-length / 2, 0), tip: port(length / 2, 0) },
      }),
      demand: { mount: "root" },
      joinName: "bend",
      ...(coat ? {} : { joint: { type: "hinge", range: [0, 90] } as const }),
      publish: { ports: { tip: "tip", root: "root" } },
    },
    places: Object.fromEntries(Object.keys(roots).map((key, i) => [key, {
      at: AutoMovieArchetypePart.ref("trunk", key), side: i < 2 ? "left" : "right",
    }])),
  });
}

function span(mesh: IAutoMovieMesh, axis: number) {
  const values = mesh.positions.filter((_, i) => i % 3 === axis);
  return [Math.min(...values), Math.max(...values)] as const;
}

function closed(mesh: IAutoMovieMesh): void {
  const topology = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(mesh);
  assert.equal(topology.boundaryEdges, 0);
  assert.equal(topology.nonManifoldEdges, 0);
  assert.equal(AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(mesh).length, 1);
}

for (const length of [0.1, 0.18])
  test(`body plan with ${length} m limbs closes each box but leaves four roots without mates`, () => {
    const { part, limbs } = bodyPlan(length);
    assert.equal(part.uses["limb"]!.copies?.length, 4);
    const fixture = openPartFixture({ animal: part });
    try {
      const { min, max } = fixture.extent("animal");
      assertTriple([max.x - min.x, max.y - min.y, fixture.weigh("animal").mass],
        [0.1 + 2 * length, 0.2, 0.0008 + 0.0036 * length], "width, height and mass", 1e-9);
      // Drive only a, leaving the other three copies in the original rest pose.
      const bend = { [limbs["a"]!.joint]: 90 };
      assertTriple(fixture.port("animal", "tip-a", bend).at, [0.05, 0.06, -length], "tip", 1e-9);
      const parts = drawings(fixture, "animal");
      assert.equal(parts.length, 5);
      const trunk = parts.find(({ part }) => part.includes("trunk"))!;
      closed(trunk.mesh);
      const seen = new Set<string>();
      for (const key of Object.keys(roots)) {
        const [x, y] = fixture.port("animal", "root-" + key).at;
        const limb = parts.find(({ mesh }) => {
          const [left, right] = span(mesh, 0);
          const [bottom, top] = span(mesh, 1);
          return Math.abs((x > 0 ? left : right) - x) < 1e-9 &&
            Math.abs((top + bottom) / 2 - y) < 1e-9;
        });
        assert.ok(limb, key);
        seen.add(limb.part);
        closed(limb.mesh);
        assert.deepEqual(rootEdges(trunk.mesh, limb.mesh), { paired: 0, worstDegrees: null }, key);
      }
      assert.equal(seen.size, 4);
      assert.equal(AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(AutoMovieGeometryMeshBuildingOperations.mergeMeshes(parts.map(({ mesh }) => mesh))).length, 5);
    } finally {
      fixture.close();
    }
  });

for (const model of ["smartCoffee", "smartStackable"] as const)
  test(`handled cup ${model} has two posts entering the wall without a shared edge`, () => {
    const fixture = openPartFixture({ cup: AutoMovieArchetypePourVessel.part({ kind: "cup", model }) });
    try {
      const parts = drawings(fixture, "cup");
      const wall = parts.find(({ part }) => part.includes("body"))!;
      const { diameter, height, mass } = AutoMovieArchetypePourVessel.MODELS.cup[model].fixed;
      closed(wall.mesh);
      assert.ok(Math.abs(fixture.weigh("cup").mass - mass) < 1e-9);
      for (const [name, offset] of [["handlePostA", 0.021], ["handlePostB", -0.021]] as const) {
        const post = parts.find(({ part }) => part.includes(name))!;
        closed(post.mesh);
        const [bottom, top] = span(post.mesh, 1);
        const [outer, inner] = span(post.mesh, 2);
        assertTriple([(top + bottom) / 2, outer, inner],
          [height / 2 + offset, -diameter / 2 - 0.03, 0.0045 - 0.95 * diameter / 2], name, 1e-9);
        assert.deepEqual(rootEdges(wall.mesh, post.mesh), { paired: 0, worstDegrees: null }, name);
      }
    } finally {
      fixture.close();
    }
  });

type Points = Record<string, readonly [number, number, number]>;
type Faces = Record<string, string[]>;

// The first ring runs around a hole in the host. Its vertices are reused,
// including at the far end when the handle returns to the wall.
function bridge(faces: Faces, name: string, start: string[], end: string[]): void {
  for (let i = 0; i < start.length; i++) {
    const j = (i + 1) % start.length;
    faces[name + "/" + i] = [start[i]!, start[j]!, end[j]!, end[i]!];
  }
}

/** A trunk with a 30 mm square opening at each limb. Only the tips have caps. */
function animalSurface(length: number): IAutoMoviePartCage {
  const vertices: Points = {};
  const faces: Faces = {};
  const heights = [-0.1, -0.075, -0.045, 0.045, 0.075, 0.1];
  const depths = [-0.02, -0.015, 0.015, 0.02];
  for (const side of [-1, 1]) {
    const grid = (i: number, j: number) => [side, i, j].join("/");
    for (const [i, y] of heights.entries())
      for (const [j, z] of depths.entries())
        vertices[grid(i, j)] = [side * 0.05, y, z];
    for (let i = 0; i < heights.length - 1; i++)
      for (let j = 0; j < depths.length - 1; j++) {
        const loop = [grid(i, j), grid(i + 1, j), grid(i + 1, j + 1), grid(i, j + 1)];
        if (side < 0) loop.reverse();
        if (j !== 1 || (i !== 1 && i !== 3)) {
          faces["trunk/" + grid(i, j)] = loop;
          continue;
        }
        const key = side > 0 ? (i === 3 ? "a" : "b") : (i === 3 ? "c" : "d");
        const tip = loop.map((root, k) => {
          const name = key + "/tip/" + k;
          const [x, y, z] = vertices[root]!;
          vertices[name] = [x + side * length, y, z];
          return name;
        });
        bridge(faces, key, loop, tip);
        faces[key + "/tip"] = tip;
      }
  }
  // Walk the outside of the negative X face once to close all four sides.
  const perimeter = ["0/0", "1/0", "2/0", "3/0", "4/0", "5/0", "5/1", "5/2",
    "5/3", "4/3", "3/3", "2/3", "1/3", "0/3", "0/2", "0/1"];
  bridge(faces, "trunk/side", perimeter.map((p) => "-1/" + p), perimeter.map((p) => "1/" + p));
  return { vertices, faces, deviation: 0.001, material: "wood" };
}

/** The rim, inner floor, wall and two ends of a single loop share one surface. */
function cupSurface(diameter: number): IAutoMoviePartCage {
  const vertices: Points = {};
  const faces: Faces = {};
  const radius = diameter / 2;
  const rim = 0.055;
  const wall = 0.0045;
  const foot = 0.9 * radius;
  // Centre one facet on the back. Its width at the waist is about 8 mm.
  const ring = (name: string, y: number, r: number) =>
    Array.from({ length: 32 }, (_, i) => {
      const angle = (i - 0.5) * Math.PI / 16;
      const key = name + "/" + i;
      vertices[key] = [r * Math.sin(angle), y, -r * Math.cos(angle)];
      return key;
    });
  const rings = [0, 0.0025, 0.0105, 0.0445, 0.0525, rim].map((y, i) =>
    ring("outer" + i, y, foot + (radius - foot) * y / rim));
  rings.push(ring("lip", rim, radius - wall), ring("floor", 0.005, foot - wall));
  faces["wall/base"] = rings[0]!;
  faces["wall/floor"] = [...rings.at(-1)!].reverse();
  const sockets: string[][] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const lower = rings[i]!;
    const upper = rings[i + 1]!;
    for (let j = 0; j < lower.length; j++) {
      const next = (j + 1) % lower.length;
      const panel = [lower[j]!, upper[j]!, upper[next]!, lower[next]!];
      if (j === 0 && (i === 1 || i === 3)) sockets.push(panel);
      else faces["wall/" + i + "/" + j] = panel;
    }
  }
  const elbow = (name: string, y: number, sign: number) =>
    [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, out], i) => {
      const key = name + "/" + i;
      vertices[key] = [x! * 0.004, y + sign * out! * 0.004, -radius - 0.03 - out! * 0.004];
      return key;
    });
  const high = elbow("top", 0.0485, 1);
  const low = elbow("bottom", 0.0065, -1);
  const [a, b, c, d] = sockets[0]!;
  bridge(faces, "upper", sockets[1]!, high);
  bridge(faces, "grip", high, low);
  bridge(faces, "lower", low, [b!, a!, d!, c!]);
  return { vertices, faces, deviation: 0.000275 };
}

// Check each triangle's source before comparing the two independently
// addressed sides of an edge. Do not average normals across the seam.
function checkRoots(
  mesh: IAutoMovieMesh,
  cage: IAutoMoviePartCage,
  host: string,
  attachments: readonly string[],
  genus: number,
): void {
  const { faceRanges, normals, indices } = mesh;
  assert.ok(faceRanges && normals && indices);
  const pieces = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(mesh);
  assert.equal(pieces.length, 1);
  const piece = pieces[0]!;
  assert.equal(piece.boundaryLoops, 0);
  assert.equal(piece.manifold, true);
  assert.equal(piece.consistentlyWound, true);
  assert.equal(piece.genus, genus);
  assert.equal(piece.faces * 3, indices.length);

  const { vertices } = AutoMovieGeometryMath.resolveMeshPhysicalVertices(mesh);
  const normal = (i: number) => ({
    x: normals[3 * i]!, y: normals[3 * i + 1]!, z: normals[3 * i + 2]!,
  });
  const edgeUses = new Map<number, { from: number; to: number; face: string }>();
  const pairs = new Map<string, number>();
  const charts = new Map<string, Set<number | null>>();
  let next = 0;
  for (const { face, first, count, corner } of faceRanges) {
    const polygon = cage.faces[face];
    assert.ok(polygon, face);
    assert.equal(first, next);
    assert.ok(Number.isSafeInteger(count) && count > 0);
    next += count;
    const corners = charts.get(face) ?? new Set<number | null>();
    corners.add(corner);
    charts.set(face, corners);
    for (let t = first; t < next; t++) {
      for (let k = 0; k < 3; k++) {
        const from: number = indices[3 * t + k]!;
        const to: number = indices[3 * t + (k + 1) % 3]!;
        const a: number = vertices[from]!;
        const b: number = vertices[to]!;
        const id = Math.min(a, b) * vertices.length + Math.max(a, b);
        const other = edgeUses.get(id);
        if (!other) {
          edgeUses.set(id, { from, to, face });
          continue;
        }
        edgeUses.delete(id);
        assert.equal(vertices[other.from], b);
        assert.equal(vertices[other.to], a);
        if (face.startsWith(host) === other.face.startsWith(host)) continue;
        const root = face.startsWith(host) ? other.face : face;
        const left = normal(from);
        const right = normal(to);
        const oppositeLeft = normal(other.to);
        const oppositeRight = normal(other.from);
        const jump = (u: IAutoMovieVector3, v: IAutoMovieVector3) => {
          assert.ok(AutoMovieGeometryVector3.dot(u, u) > 0 && AutoMovieGeometryVector3.dot(v, v) > 0, root);
          return AutoMovieGeometryVector3.angleBetween(u, v) * 180 / Math.PI;
        };
        const worst = Math.max(
          jump(left, oppositeLeft), jump(right, oppositeRight),
          jump(AutoMovieGeometryVector3.add(left, right), AutoMovieGeometryVector3.add(oppositeLeft, oppositeRight)),
        );
        pairs.set(root, Math.max(pairs.get(root) ?? 0, worst));
      }
    }
  }
  assert.equal(next * 3, indices.length);
  assert.equal(edgeUses.size, 0);
  assert.equal(charts.size, Object.keys(cage.faces).length);
  for (const [face, loop] of Object.entries(cage.faces))
    assert.deepEqual(charts.get(face), new Set(loop.length === 4 ? [null] : loop.map((_, i) => i)), face);
  assert.equal(pairs.size, 4 * attachments.length);
  for (const name of attachments)
    for (let i = 0; i < 4; i++) {
      const root = name + "/" + i;
      const degrees = pairs.get(root);
      assert.ok(degrees !== undefined && degrees <= 0.5, root + " normal jump " + degrees);
    }
}

for (const length of [0.1, 0.18])
  test(`body plan cage maps each triangle and joins four smooth roots at ${length} m`, () => {
    const coat = animalSurface(length);
    assert.equal(Object.keys(coat.vertices).length, 64);
    assert.equal(Object.keys(coat.faces).length, 62);
    const { part } = bodyPlan(length, coat);
    const fixture = openPartFixture({ animal: part });
    try {
      const meshes = drawings(fixture, "animal").filter(({ part }) => part === "coat");
      assert.equal(meshes.length, 1);
      checkRoots(meshes[0]!.mesh, coat, "trunk/", Object.keys(roots), 0);
      assert.ok(Math.abs(fixture.weigh("animal").mass - (0.0008 + 0.0036 * length)) < 1e-9);
      assertTriple(fixture.port("animal", "tip-a").at, [0.05 + length, 0.06, 0], "tip", 1e-9);
    } finally {
      fixture.close();
    }
  });

for (const model of ["smartCoffee", "smartStackable"] as const)
  test(`handled cup cage maps each triangle and joins both ends of the ${model} handle`, () => {
    const { diameter, mass } = AutoMovieArchetypePourVessel.MODELS.cup[model].fixed;
    const surface = cupSurface(diameter);
    const fixture = openPartFixture({ cup: AutoMovieArchetypePourVessel.part({ kind: "cup", model, surface }) });
    try {
      const meshes = drawings(fixture, "cup").filter(({ part }) => part === "cupSurface");
      assert.equal(meshes.length, 1);
      checkRoots(meshes[0]!.mesh, surface, "wall/", ["upper", "lower"], 1);
      assert.ok(Math.abs(fixture.weigh("cup").mass - mass) < 1e-9);
      const sites = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "cup" }, { type: "affordances" },
      ));
      const { x, y, z } = sites.find(({ id }) => id === "grip")!.frame.translation;
      assertTriple([x, y, z], [0, 0.0275, -diameter / 2 - 0.03], "grip", 1e-9);
    } finally {
      fixture.close();
    }
  });
