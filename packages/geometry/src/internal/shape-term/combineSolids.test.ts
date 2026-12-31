import type { IAutoMovieSolidCombination } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";
import { AutoMovieGeometrySolid } from "../../geometry/solid/AutoMovieGeometrySolid";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";
import { orient2d } from "../binary64/orient2d";
import { MOTION_KEY_ONE, MOTION_KEY_ZERO } from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { prepareSolidCombination } from "./prepareSolidCombination";

test("joins crossed rods without counting the overlap twice in the analytic reference", () => {
  const radius = 0.01;
  const height = 0.08;
  const overlap = 16 * radius * radius * radius / 3;
  const joined = 2 * Math.PI * radius * radius * height - overlap;
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation };
  let previous = Infinity;
  for (const count of [16, 32]) {
    const deviation = radius * (1 - Math.cos(Math.PI / (count - 0.5)));
    const made = AutoMovieGeometryModel.buildForms({
      shape: { type: "cylinder", height, radius, deviation }, physical: true,
    });
    assert.ok(made.success);
    const { volume, solid } = made.value[0]!;
    assert.ok(solid?.kind === "hull");
    assert.equal(solid.points.length, 2 * count);
    assert.ok(Math.abs(2 * volume - overlap - joined) < 1e-18);
    const contact = AutoMovieGeometryPhysics.prepareShapePairContact(solid, solid);
    const crossed = contact(origin, {
      ...origin, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    });
    assert.ok(crossed.distance < 0);

    // At each shared z the polygonal intersection is a square. Integrate
    // its piecewise quadratic area, including both halves of the section.
    let faceted = 0;
    for (let i = 0; i < count / 4; ++i) {
      const a = solid.points[i]!;
      const b = solid.points[i + 1]!;
      faceted += 8 * (b.z - a.z) * (a.x * a.x + a.x * b.x + b.x * b.x) / 3;
    }
    assert.ok(faceted > 0 && overlap - faceted > 0 && overlap - faceted < previous);
    previous = overlap - faceted;

    // At half a facet, the exact orientation predicate places the point
    // of tangency of the circles outside the supplied polygon.
    const angle = Math.PI / count;
    const x = radius * Math.cos(angle), z = radius * Math.sin(angle);
    const a = solid.points[0]!, b = solid.points[1]!;
    assert.ok(orient2d(a.x, a.z, b.x, b.z, x, z) < 0);
    const tangent = contact(origin, { position: { x: 2 * x, y: 0, z: 2 * z }, rotation });
    assert.ok(tangent.distance > 0);
    assert.ok(Math.abs(tangent.distance - 2 * radius * (1 - Math.cos(angle))) < 1e-14);
  }
  const box = AutoMovieGeometryModel.buildForms({
    shape: { type: "box", width: 1, depth: 1, height: 1 }, physical: true,
  });
  assert.ok(box.success);
  const solid = box.value[0]!.solid!;
  const contact = AutoMovieGeometryPhysics.prepareShapePairContact(solid, solid);
  const adjacent = contact(origin, { position: { x: 1, y: 0, z: 0 }, rotation });
  assert.ok(adjacent.distance === 0);
  assert.equal(adjacent.pointA.x, 0.5);
  assert.equal(adjacent.pointB.x, 0.5);
  const cube = tessellateToMesh({ type: "box", width: 1, height: 1, depth: 1 });
  const combined = mergeMeshes([cube, transformMesh(cube, { translation: { x: 1, y: 0, z: 0 } })]);
  const topology = inspectMeshTopology(combined);
  assert.equal(topology.volume, 2);
  assert.equal(topology.boundaryEdges, 0);
  assert.ok(topology.nonManifoldEdges >= 4 && !topology.watertight);
});

test("distinguishes exact cylinder overlap, tangent and gap while both supplied hull resolutions separate", () => {
  // Dyadic 3-4-5 triangle. The centres differ by 2 lambda (3,4)/512.
  // On the perpendicular bisector take the midpoint plus (2t-1)(-4,3)/512.
  // In units of radius squared, both circle equations become lambda² - 4t + 4t².
  const scale = 1n << 40n;
  const radius = 5 / 512;
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation };
  for (const count of [16, 32]) {
    const deviation = radius * (1 - Math.cos(Math.PI / (count - 0.5)));
    const made = AutoMovieGeometryModel.buildForms({
      shape: { type: "cylinder", height: 0.08, radius, deviation }, physical: true,
    });
    assert.ok(made.success);
    const solid = made.value[0]!.solid;
    assert.ok(solid?.kind === "hull");
    assert.equal(solid.points.length, 2 * count);
    const contact = AutoMovieGeometryPhysics.prepareShapePairContact(solid, solid);
    for (const step of [-1n, 0n, 1n]) {
      const n = scale + step;
      const roots = encloseUnitPolynomialRoots([
        { numerator: n * n, denominator: scale * scale },
        { numerator: -4n, denominator: 1n },
        { numerator: 4n, denominator: 1n },
      ], 0, 1, MOTION_KEY_ZERO, MOTION_KEY_ONE);
      assert.deepEqual(roots.interior.map((r) => r.after), step < 0n ? [-1, 1] : step === 0n ? [1] : []);
      if (step === 0n)
        assert.deepEqual(roots.interior.map((r) => [r.start, r.end, r.count]), [[0.5, 0.5, 1]]);
      const lambda = Number(n) / Number(scale);
      const supplied = contact(origin, {
        position: { x: 6 * lambda / 512, y: 0, z: 8 * lambda / 512 }, rotation,
      });
      assert.ok(supplied.distance > 0);
    }
  }
});

test("reads a crossed union and cuts its bores through the loft field while an exact tangent misses the sampled skin", () => {
  // Rows in millimetres. Read the straight middle, away from the closing tips.
  function rod(name: string, r: number, across: boolean): AutoMovieGeometryLoftAssembly.IPart {
    return {
      type: "part", name,
      sketch: {
        start: [0, -44, 0], end: [0, 44, 0], detail: 2,
        rows: Array.from({ length: 21 }, (_, row) =>
          Array.from({ length: 16 }, (_, i): [number, number, number] =>
            [r * Math.cos(i * Math.PI / 8), 4 * row - 40, r * Math.sin(i * Math.PI / 8)])),
      },
      places: across ? [{ origin: [0, 0, 0], axes: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] }] : [],
    };
  }
  const crossed = (r: number): AutoMovieGeometryLoftAssembly.INode => ({
    type: "union", radius: 0, children: [rod("vertical" + r, r, false), rod("horizontal" + r, r, true)],
  });
  const outer = crossed(10);
  const joined = AutoMovieGeometryLoftAssembly.prepareDistance(outer);
  const bore = AutoMovieGeometryLoftAssembly.prepareDistance({ type: "difference", radius: 0, children: [outer, crossed(6)] });
  for (const x of [-25, 0, 25])
    for (const [a, b] of [[x, 0], [0, x]] as const) {
      assert.ok(joined([a, b, 0]) < 0);
      assert.ok(bore([a, b, 0]) > 0);
      assert.ok(bore([a, b, 8]) < 0);
      assert.ok(bore([a, b, 12]) > 0);
    }
  const first = rod("first", 10, false);
  const second: AutoMovieGeometryLoftAssembly.IPart = {
    ...rod("second", 10, false),
    places: [{ origin: [12, 0, 16], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }],
  };
  const tangent = AutoMovieGeometryLoftAssembly.prepareDistance({ type: "union", radius: 0, children: [first, second] });
  // Exact Pythagorean tangency at (6, 0, 8). The field is an approximation.
  const residual = tangent([6, 0, 8]);
  assert.ok(Number.isFinite(residual) && residual !== 0);
});

const ref = (name: string): IAutoMovieSolidCombination.IOperand => ({ type: "operand", name });
const union = (...names: string[]): IAutoMovieSolidCombination.IUnion => ({ type: "union", children: names.map(ref) });
const rod = (axis: "x" | "y", radius: number, half = false): IAutoMovieSolidCombination.ICylinder => ({
  type: "cylinder", axis, radius, height: half ? 0.04 : 0.08, center: half ? [0.02, 0, 0] : [0, 0, 0],
});
const box = (min: IAutoMovieSolidCombination.Point, max: IAutoMovieSolidCombination.Point): IAutoMovieSolidCombination.IBox => ({ type: "box", min, max });
const deviation = 0.00001;

function read(input: IAutoMovieSolidCombination): IAutoMovieSolidCombination.IReader {
  const prepared = AutoMovieGeometrySolid.prepare(input);
  assert.ok(prepared.success, JSON.stringify(prepared.success ? [] : prepared.errors));
  const { mesh, ranges } = prepared.value.result;
  assert.equal(mesh.faceRanges, undefined);
  let end = 0;
  for (const range of ranges) {
    assert.equal(range.first, end);
    assert.ok(range.count > 0 && Object.hasOwn(input.operands, range.operand));
    end += range.count;
  }
  assert.equal(end * 3, mesh.indices!.length);
  const topology = inspectMeshTopology(mesh);
  assert.ok(topology.watertight && topology.volume > 0 && !topology.degenerate);
  assert.deepEqual(prepareMeshSelfContact(mesh)(mesh.positions).crossings, []);
  return prepared.value;
}

test("joins crossed rods without counting the overlap twice through the solid reader", () => {
  const operands = { x: rod("x", 0.01), y: rod("y", 0.01) };
  const term = union("x", "y");
  const { result, contains } = read({ operands, term, deviation });
  assert.equal(result.components, 1);
  assert.equal(result.handles, 0);
  assert.ok(contains([0, 0, 0]) && !contains([0.015, 0.015, 0]));
  const joined = AutoMovieGeometrySolid.combine({ operands, term, deviation: 2 * deviation });
  assert.ok(joined.success && joined.value.volume === result.volume);
  const overlap = read({ operands, term: { ...term, type: "intersection" }, deviation });
  // Simpson's rule integrates the quadratic section area exactly.
  const expected = (0.02 / 6) * (4 * 0.02 * 0.02);
  assert.ok(Math.abs(overlap.result.volume - expected) < 1e-19);
  assert.ok(Math.abs(result.volume + expected - 2 * Math.PI * 0.01 ** 2 * 0.08) < 1e-19);
  assert.deepEqual(new Set(result.ranges.map((r) => r.operand)), new Set(["x", "y"]));
  assert.deepEqual(new Set(overlap.result.ranges.map((r) => r.face)), new Set(["wall"]));
});

test("cuts three clear ports with two handles and distinguishes a four-port crossing", () => {
  for (const tee of [true, false]) {
    const operands = {
      stem: rod("y", 0.01), branch: rod("x", 0.01, tee),
      bore: rod("y", 0.006), drill: rod("x", 0.006, tee),
    };
    const term: IAutoMovieSolidCombination.IDifference = {
      type: "difference", children: [union("stem", "branch"), union("bore", "drill")],
    };
    const { result, contains } = read({ operands, term, deviation, single: true });
    assert.equal(result.components, 1);
    assert.equal(result.handles, tee ? 2 : 3);
    const length = tee ? 0.12 : 0.16;
    const wall = Math.PI * length * (0.01 ** 2 - 0.006 ** 2);
    const shared = (tee ? 8 : 16) * (0.01 ** 3 - 0.006 ** 3) / 3;
    assert.ok(Math.abs(result.volume - (wall - shared)) < 1e-19);
    for (const distance of [0, 0.005, 0.015, 0.04]) {
      assert.ok(!contains([0, distance, 0]) && !contains([0, -distance, 0]) && !contains([distance, 0, 0]));
      assert.ok(contains([0, distance, 0.008]) && contains([distance, 0, 0.008]));
    }
    assert.ok(contains([0.02, 0, 0.006]) && !contains([0.02, 0, 0.005999999]));
    assert.equal(contains([-0.02, 0, 0.008]), !tee);
    for (const cutter of ["bore", "drill"]) {
      const rows = result.ranges.filter((r) => r.operand === cutter);
      assert.ok(rows.length && rows.every((r) => r.face === "wall"));
    }
    if (tee) assert.ok(!result.ranges.some((r) => r.operand === "branch" && r.face === "start"));
  }
});

test("regularizes coincident box faces and keeps the closure of occupied cells after edits", () => {
  const translated = AutoMovieGeometrySolid.combine({
    operands: { far: box([1e9, 1e9, 0], [1e9 + 1, 1e9 + 1, 1]) }, term: ref("far"), deviation,
  });
  assert.ok(translated.success && translated.value.volume === 1);
  const corner: [number, number, number] = [1, 1, 1];
  const a = box([0, 0, 0], corner);
  const b = box([1, 0, 0], [2, 1, 1]);
  const term = union("a", "b");
  const reader = read({ operands: { a, b }, term, deviation });
  assert.equal(reader.result.volume, 2);
  assert.equal(reader.result.components, 1);
  assert.ok(!reader.result.ranges.some((r) => r.face === (r.operand === "a" ? "x+" : "x-")));
  corner[0] = 0.5;
  assert.ok(reader.contains([0.75, 0.5, 0.5]));
  assert.ok(!read({ operands: { a, b }, term, deviation }).contains([0.75, 0.5, 0.5]));
  for (const end of [2, 3]) {
    const cavity = read({
      operands: { a: box([0, 0, 0], [3, 3, 3]), b: box([1, 1, 1], [end, 2, 2]) },
      term: { ...term, type: "difference" }, deviation, single: true,
    });
    assert.equal(cavity.result.volume, 28 - end);
    assert.equal(cavity.result.components, 1);
    assert.equal(cavity.result.handles, 0);
    assert.ok(cavity.contains([1, 1.5, 1.5]) && !cavity.contains([1.5, 1.5, 1.5]));
    assert.equal(cavity.contains([3, 1.5, 1.5]), end !== 3);
  }
});

test("measures unequal perpendicular cylinders and retains the two curved face owners", () => {
  const radius = 5 / 512;
  for (const r of [0.005, 0.0078125]) {
    const a = rod("y", radius), b = rod("x", r);
    const operands = { a, b };
    const term = union("a", "b");
    const both = read({ operands, term: { ...term, type: "intersection" }, deviation });
    const joined = read({ operands, term, deviation });
    const cut = read({ operands, term: { ...term, type: "difference" }, deviation });
    const va = Math.PI * radius * radius * a.height;
    const vb = Math.PI * r * r * b.height;
    assert.ok(Math.abs(joined.result.volume + both.result.volume - va - vb) < 1e-19);
    assert.ok(Math.abs(cut.result.volume + both.result.volume - va) < 1e-19);
    assert.equal(cut.result.handles, 1);
    assert.deepEqual(new Set(both.result.ranges.map((range) => range.operand)), new Set(["a", "b"]));
    assert.ok(both.contains([0, 0, r]) && !both.contains([0, 0, r + 0.00001]));
  }
});

test("keeps an eccentric bore under axis permutations, duplicated cuts and later edits", () => {
  for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
    const point = (radial: number, axial: number): [number, number, number] => {
      const p: [number, number, number] = [0, 0, 0];
      p[i] = axial;
      p[(i + 1) % 3] = radial;
      return p;
    };
    const center = point(0.5, 0);
    const blank: IAutoMovieSolidCombination.ICylinder = { type: "cylinder", axis, center: point(0, 0), radius: 1, height: 2 };
    const drill: IAutoMovieSolidCombination.ICylinder = { type: "cylinder", axis, center, radius: 0.25, height: 4 };
    const input: IAutoMovieSolidCombination = {
      operands: { blank, drill }, deviation: 0.002, single: true,
      term: { type: "difference", children: [ref("blank"), ref("drill"), ref("drill")] },
    };
    const first = read(input);
    assert.equal(first.result.handles, 1);
    assert.equal(first.result.volume, Math.PI * 1.875);
    for (const end of [-1, 0, 1]) {
      assert.ok(first.contains(point(0.25, end)) && first.contains(point(0.75, end)));
      assert.ok(!first.contains(point(0.5, end)) && first.contains(point(0, end)));
    }
    center[(i + 1) % 3] = -0.5;
    const next = read(input);
    assert.ok(!next.contains(point(-0.5, 0)) && next.contains(point(0.5, 0)));
    assert.ok(first.contains(point(-0.5, 0)) && !first.contains(point(0.5, 0)));
    const empty = AutoMovieGeometrySolid.prepare({
      ...input, term: { type: "difference", children: [ref("blank"), ref("blank")] },
    });
    assert.ok(!empty.success && empty.value.operands === input.operands);
    assert.match(empty.errors[0]!.reason, /empty/);
    center[(i + 1) % 3] = 0.75;
    const tangent = AutoMovieGeometrySolid.prepare(input);
    assert.ok(!tangent.success && tangent.value.operands === input.operands);
    assert.equal(tangent.errors[0]!.kind, "undecided");
  }
});

test("separates unresolved curves, tangencies, empty and nonmanifold results with the original operands", () => {
  const r = 5 / 512;
  const a = rod("y", r);
  const term = union("a", "b");
  function rejected(input: IAutoMovieSolidCombination, reason: RegExp): void {
    const result = AutoMovieGeometrySolid.combine(input);
    assert.ok(!result.success);
    assert.equal(result.value.operands, input.operands);
    assert.match(result.errors[0]!.reason, reason);
    assert.deepEqual(AutoMovieGeometrySolid.prepare(input), result);
  }
  const moved = (factor: number): IAutoMovieSolidCombination.ICylinder => ({ ...a, center: [6 * factor / 512, 0, 8 * factor / 512] });
  const tangent = { operands: { a, b: moved(1) }, term, deviation };
  rejected(tangent, /Tangent/);
  rejected({ ...tangent, term: { ...term, type: "intersection" } }, /empty/);
  const cut = read({ ...tangent, term: { ...term, type: "difference" } });
  assert.ok(Math.abs(cut.result.volume - Math.PI * r ** 2 * a.height) < 1e-19);
  rejected({ ...tangent, operands: { a, b: moved(1 - 2 ** -40) } }, /Offset/);
  const separated = { ...tangent, operands: { a, b: moved(1 + 2 ** -40) } };
  assert.equal(read(separated).result.components, 2);
  rejected({ ...separated, single: true }, /connected/);
  rejected({ operands: { a, b: { ...rod("x", r), height: r } }, term, deviation }, /end plane/);
  const branch = rod("x", 0.005);
  rejected({ operands: { a, b: branch, c: { ...branch, center: [0, 0.009, 0] } },
    term: union("a", "b", "c"), deviation }, /Offset/);
  const cube = box([0, 0, 0], [1, 1, 1]);
  rejected({ operands: { a: cube, b: cube }, term: { ...term, type: "difference" }, deviation }, /empty/);
  rejected({ operands: { a: cube, b: box([1, 1, 0], [2, 2, 1]) }, term, deviation }, /nonmanifold/);
  rejected({ operands: { a: cube, b: { type: "mesh", mesh: {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: null, skin: null,
  } } }, term, deviation }, /open surface/);
});

test("indexes separated occupied cells once and restores membership after edits", () => {
  for (const n of [8, 16]) {
    const operands: Record<string, IAutoMovieSolidCombination.IBox> = {};
    let builds = 0;
    for (let i = 0; i < n; ++i) {
      const block = box([2 * i, 0, 0], [2 * i + 1, 1, 1]);
      Object.defineProperty(operands, String(i), {
        enumerable: true,
        configurable: true,
        get() { ++builds; return block; },
      });
    }
    const input = { operands, term: union(...Object.keys(operands)), deviation };
    const retained = read(input);
    assert.equal(builds, n);
    const last = 2 * n - 1;
    for (const x of [last, last + 1, last - 0.5, last - 1, 0, last]) {
      let reads = 0;
      const probe: [number, number, number] = [x, 0.5, 0.5];
      Object.defineProperty(probe, 0, { get() { ++reads; return x; } });
      const expected = Array.from({ length: n }, (_, i) => i)
        .some((i) => probe[0] >= 2 * i && probe[0] <= 2 * i + 1);
      const linear = reads;
      reads = 0;
      assert.equal(retained.contains(probe), expected);
      const limit = Math.log2(n) + 3;
      assert.ok(reads <= limit, `${reads} coordinate reads for ${n} blocks`);
      if (x === last) assert.ok(linear > limit);
    }
    assert.equal(builds, n);
    const source = structuredClone(input);
    for (const high of [last + 1, last - 1, last]) {
      const edited = { ...source, operands: {
        ...source.operands, [n - 1]: box([last - 1, 0, 0], [high, 1, 1]),
      } };
      const prepared = AutoMovieGeometrySolid.prepare(edited);
      const direct = AutoMovieGeometrySolid.combine(structuredClone(edited));
      if (!prepared.success) {
        assert.ok(!direct.success && high === last - 1);
        assert.deepEqual(prepared.errors, direct.errors);
      } else {
        assert.ok(direct.success && high > last - 1);
        assert.deepEqual(prepared.value.result, direct.value);
        assert.equal(prepared.value.contains([last + 1, 0.5, 0.5]), high > last);
        if (high === last) assert.deepEqual(prepared.value.result, retained.result);
      }
      assert.ok(!retained.contains([last + 1, 0.5, 0.5]));
    }
  }
});

test("prunes disjoint operand bounds before narrow comparisons at fixed meeting count", () => {
  for (const n of [8, 16]) {
    const operands: Record<string, IAutoMovieSolidCombination.Operand> = { a: rod("x", 0.01), b: rod("y", 0.01) };
    for (let i = 1; i <= n; ++i) operands["box" + i] = box([2 * i, 0, 0], [2 * i + 1, 1, 1]);
    const pairs: string[][] = [];
    const answer = prepareSolidCombination({ operands, term: union(...Object.keys(operands)), deviation },
      (a, b) => pairs.push([a, b]));
    assert.ok(answer.success);
    assert.equal(answer.value.result.components, n + 1);
    assert.deepEqual(pairs, [["a", "b"]]);
  }
});

test("drills through both planar stock faces with a retained circular cut boundary", () => {
  const operands = {
    stock: box([-0.02, -0.02, -0.01], [0.02, 0.02, 0.01]),
    cut: { ...rod("y", 0.005), axis: "z" as const },
  };
  const { result, contains } = read({
    operands, term: { type: "difference", children: [ref("stock"), ref("cut")] }, deviation,
  });
  assert.equal(result.handles, 1);
  assert.equal(result.components, 1);
  assert.ok(Math.abs(result.volume - 0.02 * (0.04 ** 2 - Math.PI * 0.005 ** 2)) < 1e-19);
  for (const z of [-0.01, 0, 0.01]) {
    assert.ok(!contains([0, 0, z]) && !contains([0.0049999, 0, z]));
    assert.ok(contains([0.005, 0, z]) && contains([0, 0.01, z]));
  }
  assert.ok(result.ranges.some((r) => r.operand === "cut" && r.face === "wall"));
});
