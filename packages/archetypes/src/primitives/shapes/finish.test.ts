import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModelDraw,
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeMatter } from "../physics";
import { AutoMovieArchetypeFinish } from "./AutoMovieArchetypeFinish";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const PORT = {
  frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
  accepts: "both",
} as const;
const SITE = {
  frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
  surface: { type: "point" },
} as const;

type Shape = IAutoMoviePartLeaf["element"]["shape"];
type Vec3 = readonly [number, number, number];

let compiler: AutoMovieCompiler;
let sequence = 0;

beforeAll(() => {
  compiler = new AutoMovieCompiler();
});
afterAll(() => {
  compiler.close();
});

function finishLeaf(
  shape: Shape,
  drawing?: AutoMovieArchetypeFinish.Drawing,
  matter: IAutoMovieArchetypeSolid["matter"] = AutoMovieArchetypeMatter.weighed("oak"),
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, ...matter },
    ports: { base: PORT },
    sites: { mark: SITE },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

function meshOf(
  part: IAutoMoviePart,
  detail: "low" | "high",
  options: Omit<IAutoMoviePartUse, "part" | "detail"> = {},
): IAutoMovieMesh {
  const id = `finish-${++sequence}`;
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part, { detail, ...options }))),
  );
  const partId = publication.model.parts[0]!.id;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }),
  );
  try {
    return requireArchetypeFixture(
      reader.read({ type: "mesh", part: partId, state: {} }),
    ).mesh;
  } finally {
    reader.close();
  }
}

function pointsOf(mesh: IAutoMovieMesh): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i < mesh.positions.length; i += 3)
    points.push([mesh.positions[i]!, mesh.positions[i + 1]!, mesh.positions[i + 2]!]);
  return points;
}

function boundsOf(mesh: IAutoMovieMesh): { readonly min: Vec3; readonly max: Vec3 } {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const [x, y, z] of pointsOf(mesh)) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z);
  }
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
}

function highAndLow(leaf: IAutoMoviePartLeaf): { low: IAutoMovieMesh; high: IAutoMovieMesh } {
  return { low: meshOf(leaf, "low"), high: meshOf(leaf, "high") };
}

function boundsOfPart(
  part: IAutoMoviePart,
  detail: "low" | "high",
  options: Omit<IAutoMoviePartUse, "part" | "detail"> = {},
): { readonly min: Vec3; readonly max: Vec3 } {
  const id = `finish-${++sequence}`;
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part, { detail, ...options }))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }),
  );
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  try {
    for (const piece of publication.model.parts) {
      const mesh = requireArchetypeFixture(
        reader.read({ type: "mesh", part: piece.id, state: {} }),
      ).mesh;
      const b = boundsOf(mesh);
      minX = Math.min(minX, b.min[0]);
      minY = Math.min(minY, b.min[1]);
      minZ = Math.min(minZ, b.min[2]);
      maxX = Math.max(maxX, b.max[0]);
      maxY = Math.max(maxY, b.max[1]);
      maxZ = Math.max(maxZ, b.max[2]);
    }
  } finally {
    reader.close();
  }
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
}

function assertKeepsExtents(leaf: IAutoMoviePartLeaf): IAutoMovieMesh {
  const a = boundsOfPart(leaf, "low");
  const high = meshOf(leaf, "high");
  const b = boundsOf(high);
  for (let axis = 0; axis < 3; ++axis) {
    assert.ok(Math.abs(a.min[axis]! - b.min[axis]!) <= 1e-6, `low ${axis}: ${a.min[axis]} vs ${b.min[axis]}`);
    assert.ok(Math.abs(a.max[axis]! - b.max[axis]!) <= 1e-6, `high ${axis}: ${a.max[axis]} vs ${b.max[axis]}`);
  }
  return high;
}

function radial(points: readonly Vec3[], axis: "x" | "y" | "z"): number[] {
  return points.map(([x, y, z]) =>
    axis === "x" ? Math.hypot(y, z) : axis === "y" ? Math.hypot(x, z) : Math.hypot(x, y));
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function rayTriangle(origin: Vec3, direction: Vec3, a: Vec3, b: Vec3, c: Vec3): number | null {
  const edge1 = sub(b, a);
  const edge2 = sub(c, a);
  const product = cross(direction, edge2);
  const determinant = dot(edge1, product);
  if (Math.abs(determinant) <= 1e-15) return null;
  const inverse = 1 / determinant;
  const tvec = sub(origin, a);
  const u = dot(tvec, product) * inverse;
  if (u < -1e-9 || u > 1 + 1e-9) return null;
  const qvec = cross(tvec, edge1);
  const v = dot(direction, qvec) * inverse;
  if (v < -1e-9 || u + v > 1 + 1e-9) return null;
  const t = dot(edge2, qvec) * inverse;
  return t >= -1e-12 ? t : null;
}

function firstHit(mesh: IAutoMovieMesh, origin: Vec3, direction: Vec3): number | null {
  const points = mesh.positions;
  const count = mesh.indices ? mesh.indices.length : points.length / 3;
  const vertex = (index: number): Vec3 => [
    points[3 * index]!, points[3 * index + 1]!, points[3 * index + 2]!,
  ];
  let nearest: number | null = null;
  for (let i = 0; i < count; i += 3) {
    const a = mesh.indices ? mesh.indices[i]! : i;
    const b = mesh.indices ? mesh.indices[i + 1]! : i + 1;
    const c = mesh.indices ? mesh.indices[i + 2]! : i + 2;
    const hit = rayTriangle(origin, direction, vertex(a), vertex(b), vertex(c));
    if (hit !== null && (nearest === null || hit < nearest)) nearest = hit;
  }
  return nearest;
}

describe("finish", () => {
  test("finish eased rounds each corner inside the box and keeps extents", () => {
    const leaf = finishLeaf({ type: "box", width: 0.2, height: 0.1, depth: 0.4 }, AutoMovieArchetypeFinish.eased({ edge: 0.2 }));
    const { low, high } = highAndLow(leaf);
    const lowBounds = boundsOf(low);
    const highBounds = boundsOf(high);
    for (const [index, size] of [0.2, 0.1, 0.4].entries()) {
      assert.ok(Math.abs((lowBounds.max[index]! - lowBounds.min[index]!) - size) <= 1e-9);
      assert.ok(Math.abs((highBounds.max[index]! - highBounds.min[index]!) - size) <= 1e-6);
    }
    // The corner radius is 0.2 of the shortest side 0.1, so 0.02.  A ray from each
    // corner along the diagonal meets the rounded surface r * (1 - 1 / sqrt(3)) inside.
    const radius = 0.02;
    const expected = radius * (1 - 1 / Math.sqrt(3));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const corner: Vec3 = [sx * 0.1, sy * 0.05, sz * 0.2];
      const inward: Vec3 = [-sx, -sy, -sz];
      const hit = firstHit(high, corner, inward);
      assert.ok(hit !== null, `no corner hit at ${sx}, ${sy}, ${sz}`);
      assert.ok(Math.abs(hit - expected) <= 0.001, `corner ${sx},${sy},${sz}: ${hit} vs ${expected}`);
    }
    // Control: the low drawing is the sharp box and has vertices at every corner.
    const lowPoints = pointsOf(low);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
      assert.ok(lowPoints.some(([x, y, z]) =>
        Math.abs(x - sx * 0.1) <= 1e-9 &&
        Math.abs(y - sy * 0.05) <= 1e-9 &&
        Math.abs(z - sz * 0.2) <= 1e-9));
  });

  test("finish turned keeps extents and turns alike about every axis", () => {
    const cone = finishLeaf(
      { type: "cylinder", radius: 0.05, height: 0.2 },
      AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [0.5, 1]] }),
    );
    const coneHigh = assertKeepsExtents(cone);
    const coneBounds = boundsOf(coneHigh);
    assert.ok(Math.abs((coneBounds.max[0]! - coneBounds.min[0]!) - 0.1) <= 1e-6);
    assert.ok(Math.abs((coneBounds.max[1]! - coneBounds.min[1]!) - 0.2) <= 1e-6);
    assert.ok(Math.abs((coneBounds.max[2]! - coneBounds.min[2]!) - 0.1) <= 1e-6);
    const top = pointsOf(coneHigh).filter(([, y]) => Math.abs(y - coneBounds.max[1]!) <= 1e-6);
    assert.ok(top.length > 0);
    const topReach = Math.max(...radial(top, "y"));
    assert.ok(Math.abs(topReach - 0.025) <= 0.001, `top radius ${topReach}`);

    const radii: Record<"x" | "y" | "z", number[]> = { x: [], y: [], z: [] };
    for (const axis of ["x", "y", "z"] as const) {
      const sphere = finishLeaf(
        { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        AutoMovieArchetypeFinish.turned({ meridian: [[0, 0], [1, 0.5], [0, 1]], axis }),
      );
      const high = assertKeepsExtents(sphere);
      radii[axis] = radial(pointsOf(high), axis).sort((a, b) => a - b);
    }
    for (const axis of ["x", "z"] as const) {
      assert.equal(radii[axis].length, radii.y.length);
      for (const [index, value] of radii.y.entries())
        assert.ok(Math.abs(radii[axis][index]! - value) <= 1e-6, `${axis} radius ${index}`);
    }
  });

  test("finish ring keeps extents and bore in each of its three wall modes", () => {
    const cases = [
      {
        leaf: finishLeaf(
          {
            type: "tube",
            stations: [{ y: 0, outer: 0.1, inner: 0.08 }, { y: 0.1, outer: 0.1, inner: 0.08 }],
          },
          AutoMovieArchetypeFinish.ring({ section: [[0.75, 0], [1, 0.5], [0.75, 1]] }),
        ),
        inner: 0.095,
        outer: 0.1,
      },
      {
        leaf: finishLeaf(
          { type: "cylinder", radius: 0.05, height: 0.05 },
          AutoMovieArchetypeFinish.ring({ section: [[0, 0], [1, 0], [1, 1], [0, 1]], bore: 0.5 }),
        ),
        inner: 0.025,
        outer: 0.05,
      },
      {
        leaf: finishLeaf(
          { type: "cylinder", radius: 0.05, height: 0.02 },
          AutoMovieArchetypeFinish.ring({ section: [[1, 0], [1, 1], [0, 1], [0, 0]], bore: "square" }),
        ),
        inner: 0.03,
        outer: 0.05,
      },
    ];
    for (const { leaf, inner, outer } of cases) {
      const high = assertKeepsExtents(leaf);
      const values = radial(pointsOf(high), "y");
      assert.ok(Math.abs(Math.min(...values) - inner) <= 0.001, `ring inner ${Math.min(...values)} vs ${inner}`);
      assert.ok(Math.abs(Math.max(...values) - outer) <= 0.001, `ring outer ${Math.max(...values)} vs ${outer}`);
    }
  });

  test("finish edged cut and plate keep extents and one inset", () => {
    const edged = finishLeaf(
      { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      AutoMovieArchetypeFinish.edged({
        along: "y", unit: "y", corner: 0.1,
        stations: [[0, 0.1], [0.5, 0], [1, 0.1]],
      }),
    );
    const edgedHigh = assertKeepsExtents(edged);
    const edgedBounds = boundsOf(edgedHigh);
    const edgedFace = pointsOf(edgedHigh).filter(([, y]) => Math.abs(y - edgedBounds.min[1]!) <= 1e-3);
    assert.ok(edgedFace.length > 0);
    assert.ok(Math.abs(Math.max(...edgedFace.map(([x]) => Math.abs(x))) - 0.08) <= 0.001);

    const cut = finishLeaf(
      {
        type: "extrusion", depth: 0.2,
        outer: [
          { x: -0.2, y: -0.1 }, { x: 0.2, y: -0.1 }, { x: 0.2, y: 0.1 }, { x: -0.2, y: 0.1 },
        ],
      },
      AutoMovieArchetypeFinish.cut({ unit: "z", stations: [[0, 0.1], [0.2, 0], [0.8, 0], [1, 0.1]] }),
    );
    const cutHigh = assertKeepsExtents(cut);
    const cutBounds = boundsOf(cutHigh);
    const cutFace = pointsOf(cutHigh).filter(([, , z]) => Math.abs(z - cutBounds.min[2]!) <= 1e-3);
    assert.ok(cutFace.length > 0);
    assert.ok(Math.abs(Math.max(...cutFace.map(([x]) => Math.abs(x))) - 0.18) <= 0.001);

    const plate = finishLeaf(
      { type: "box", width: 0.4, height: 0.2, depth: 0.3 },
      AutoMovieArchetypeFinish.plate({
        axis: "y",
        outline: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
        holes: [[[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]]],
        stations: [[0, 0.9], [0.5, 1], [1, 0.9]],
      }),
    );
    const plateHigh = assertKeepsExtents(plate);
    const plateBounds = boundsOf(plateHigh);
    const plateFace = pointsOf(plateHigh).filter(([, y]) => Math.abs(y - plateBounds.min[1]!) <= 1e-3);
    assert.ok(plateFace.length > 0);
    assert.ok(Math.abs(Math.max(...plateFace.map(([x]) => Math.abs(x))) - 0.18) <= 0.001);
    const platePoints = pointsOf(plateHigh);
    assert.ok(platePoints.some(([x, , z]) => Math.abs(Math.abs(x) - 0.04) <= 0.002 && Math.abs(Math.abs(z) - 0.03) <= 0.002));
  });

  test("finish ribbed gives twelve equal ribs and keeps the tube bore open", () => {
    const leaf = finishLeaf(
      {
        type: "tube",
        stations: [{ y: 0, outer: 0.05, inner: 0.04 }, { y: 0.2, outer: 0.05, inner: 0.04 }],
      },
      AutoMovieArchetypeFinish.ribbed({
        count: 12,
        pitch: [[0, 0.85], [0.5, 1]],
        stations: [[0, 0.85, 1], [1, 0.85, 1]],
      }),
    );
    const high = meshOf(leaf, "high");
    const bounds = boundsOf(high);
    assert.ok(Math.abs(bounds.min[1]) <= 1e-9 && Math.abs(bounds.max[1] - 0.2) <= 1e-9);
    const points = pointsOf(high);
    const radii = radial(points, "y");
    assert.ok(Math.min(...radii) >= 0.04 - 0.001, `bore closed: ${Math.min(...radii)}`);
    assert.ok(Math.abs(Math.max(...radii) - 0.05) <= 0.001);
    const angles = [...new Set(points.filter((_, index) => radii[index]! >= 0.05 - 0.001).map(([x, , z]) => {
      const angle = Math.atan2(z, x);
      return Math.round((((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 1e4);
    }))].sort((a, b) => a - b);
    assert.equal(angles.length, 12);
    for (let i = 0; i < angles.length; ++i) {
      const next = i + 1 === angles.length ? angles[0]! + 2 * Math.PI * 1e4 : angles[i + 1]!;
      const gap = (next - angles[i]!) / 1e4;
      assert.ok(Math.abs(gap - (2 * Math.PI) / 12) <= 0.01, `rib gap ${gap}`);
    }
  });

  test("finish changes leave mass ports sites and solids equal", () => {
    const cases: readonly (readonly [Shape, AutoMovieArchetypeFinish.Drawing])[] = [
      [{ type: "box", width: 0.2, height: 0.1, depth: 0.4 }, AutoMovieArchetypeFinish.eased({ edge: 0.2 })],
      [{ type: "cylinder", radius: 0.05, height: 0.2 }, AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [0.5, 1]] })],
      [{
        type: "tube",
        stations: [{ y: 0, outer: 0.1, inner: 0.08 }, { y: 0.1, outer: 0.1, inner: 0.08 }],
      }, AutoMovieArchetypeFinish.ring({ section: [[0.75, 0], [1, 0.5], [0.75, 1]] })],
      [{ type: "box", width: 0.2, height: 0.2, depth: 0.2 }, AutoMovieArchetypeFinish.edged({
        along: "y", unit: "y", corner: 0.1, stations: [[0, 0.1], [1, 0.1]],
      })],
      [{
        type: "extrusion", depth: 0.2,
        outer: [
          { x: -0.2, y: -0.1 }, { x: 0.2, y: -0.1 }, { x: 0.2, y: 0.1 }, { x: -0.2, y: 0.1 },
        ],
      }, AutoMovieArchetypeFinish.cut({ unit: "z", stations: [[0, 0.1], [1, 0.1]] })],
      [{ type: "box", width: 0.4, height: 0.2, depth: 0.3 }, AutoMovieArchetypeFinish.plate({
        axis: "y", outline: [[-1, -1], [1, -1], [1, 1], [-1, 1]], stations: [[0, 1], [1, 1]],
      })],
      [{
        type: "tube",
        stations: [{ y: 0, outer: 0.05, inner: 0.04 }, { y: 0.2, outer: 0.05, inner: 0.04 }],
      }, AutoMovieArchetypeFinish.ribbed({ count: 12, pitch: [[0, 0.85], [0.5, 1]], stations: [[0, 0.85, 1], [1, 0.85, 1]] })],
    ];
    for (const [shape, drawing] of cases) {
      const base = readPartProducts(compiler, AutoMovieArchetypePart.use(finishLeaf(shape), { detail: "high" }));
      const drawn = readPartProducts(compiler, AutoMovieArchetypePart.use(finishLeaf(shape, drawing), { detail: "high" }));
      assert.deepEqual(base.errors, []);
      assert.deepEqual(drawn.errors, []);
      assert.deepEqual(drawn.masses, base.masses);
      assert.deepEqual(drawn.ports, base.ports);
      assert.deepEqual(drawn.sites, base.sites);
      assert.deepEqual(drawn.solids, base.solids);
      assert.ok(base.looks && drawn.looks);
      const lookKeys = Object.keys(base.looks).sort();
      assert.deepEqual(Object.keys(drawn.looks).sort(), lookKeys);
      const primary = lookKeys[0]!;
      assert.deepEqual(drawn.looks[primary], base.looks[primary]);
      // Multi-cell whole-part finishes keep extra cells clear (opacity: 0) per applyModelDrawings.
      for (const key of lookKeys) {
        if (key === primary) continue;
        assert.equal(drawn.looks[key]?.opacity, 0, `extra cell ${key} should be hidden`);
      }
    }
  });

  test("matter and finish compose two unrelated families from Core and public names", () => {
    const sign = finishLeaf(
      { type: "box", width: 0.4, height: 0.3, depth: 0.02 },
      AutoMovieArchetypeFinish.eased({ edge: 0.1 }),
      AutoMovieArchetypeMatter.weighed("oak"),
    );
    const gasket = finishLeaf(
      {
        type: "extrusion", depth: 0.01,
        outer: [
          { x: -0.1, y: -0.1 }, { x: 0.1, y: -0.1 }, { x: 0.1, y: 0.1 }, { x: -0.1, y: 0.1 },
        ],
      },
      AutoMovieArchetypeFinish.cut({ unit: "z", stations: [[0, 0.02], [1, 0.02]] }),
      AutoMovieArchetypeMatter.weighed("steel"),
    );
    for (const [leaf, mass, material] of [
      [sign, 0.4 * 0.3 * 0.02 * 750, "wood"],
      [gasket, 0.2 * 0.2 * 0.01 * 7850, "steel"],
    ] as const) {
      const result = readPartProducts(compiler, AutoMovieArchetypePart.use(leaf, { detail: "high" }));
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.warnings, []);
      assert.ok(result.weight);
      assert.ok(Math.abs(result.weight.mass - mass) <= 1e-9);
      const solids = Object.values(result.solids ?? {}).flat();
      assert.deepEqual(solids.map(({ material: actual }) => actual), [material]);
    }
  });

  test("finish symbolic shares resolve and mirrored uses keep their extents", () => {
    const shape: Shape = { type: "box", width: 0.2, height: 0.1, depth: 0.4 };
    const drawing = AutoMovieArchetypeFinish.eased({ edge: { dimension: "edge" } });
    const draw: IAutoMovieModelDraw = {
      family: "finish-symbolic",
      units: { edge: "" },
      fixed: { edge: 0.2 },
    };
    const high = meshOf(finishLeaf(shape, drawing), "high", { draw });
    const literal = meshOf(
      finishLeaf(shape, AutoMovieArchetypeFinish.eased({ edge: 0.2 })),
      "high",
    );
    const a = boundsOf(high);
    const b = boundsOf(literal);
    for (let axis = 0; axis < 3; ++axis) {
      assert.ok(Math.abs(a.min[axis]! - b.min[axis]!) <= 1e-9, `symbolic min ${axis}`);
      assert.ok(Math.abs(a.max[axis]! - b.max[axis]!) <= 1e-9, `symbolic max ${axis}`);
    }
    const mirrored = meshOf(
      finishLeaf(shape, AutoMovieArchetypeFinish.eased({ edge: 0.2 })),
      "high",
      { mirror: "x" },
    );
    const reflected = boundsOf(mirrored);
    for (let axis = 0; axis < 3; ++axis) {
      assert.ok(Math.abs(reflected.min[axis]! - b.min[axis]!) <= 1e-6, `mirror min ${axis}`);
      assert.ok(Math.abs(reflected.max[axis]! - b.max[axis]!) <= 1e-6, `mirror max ${axis}`);
    }
  });

  test("finish faulty part reports independent findings in order and keeps its sibling", () => {
    const faulty = finishLeaf(
      { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      AutoMovieArchetypeFinish.eased({ edge: 0.1 }),
      { ...AutoMovieArchetypeMatter.weighed("oak"), opacity: -1, roughness: -0.5 },
    );
    const single = AutoMovieGeometryModel.assemblePart({ id: "finish-fault", root: AutoMovieArchetypePart.use(faulty) });
    assert.ok(!single.success && single.value);
    assert.deepEqual(
      single.errors.map(({ producer, kind, segments }) => [producer, kind, ...segments]),
      [
        ["model.assembly", "range", "root", "element", "opacity"],
        ["model.assembly", "range", "root", "element", "roughness"],
      ],
    );

    const healthy = finishLeaf(
      { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      AutoMovieArchetypeFinish.eased({ edge: 0.1 }),
      AutoMovieArchetypeMatter.weighed("steel"),
    );
    const pair = AutoMovieArchetypePart.assemble({
      base: "healthy",
      uses: { healthy: AutoMovieArchetypePart.use(healthy), faulty: AutoMovieArchetypePart.use(faulty) },
      joins: { faulty: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("healthy", "base"), AutoMovieArchetypePart.ref("faulty", "base")) },
    });
    const both = AutoMovieGeometryModel.assemblePart({ id: "finish-fault-pair", root: AutoMovieArchetypePart.use(pair) });
    assert.ok(!both.success && both.value);
    assert.ok(both.value.model.parts.length >= 2);
    assert.ok(Object.values(both.value.model.surfaces).includes("steel"));
  });
});
