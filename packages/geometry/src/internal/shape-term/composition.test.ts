import type {
  IAutoMovieMesh,
  IAutoMovieSolidCombination,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";
import { AutoMovieGeometrySolid } from "../../geometry/solid/AutoMovieGeometrySolid";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { transformMesh } from "../mesh-building/transformMesh";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { prepareSolidCombination } from "./prepareSolidCombination";

type Operation = Exclude<IAutoMovieSolidCombination.Term["type"], "operand">;
type Pair = readonly [Operation | "wall", Operation | "wall"];
type Interval = readonly [number, number];
type Expected = readonly [readonly Interval[], string] | "unsupported" | "shell";

const ref = (name: string): IAutoMovieSolidCombination.IOperand => ({ type: "operand", name });
const box = (x: number, end: number): IAutoMovieSolidCombination.IBox => ({ type: "box", min: [x, 0, 0], max: [end, 2, 3] });
const deviation = 0.00001;
const wall = { thickness: 0.25 };
const innerUnion: IAutoMovieSolidCombination.IUnion = { type: "union", children: [ref("a"), ref("b")] };
const joined: IAutoMovieSolidCombination = { operands: { a: box(1, 5), b: box(3, 7) }, term: innerUnion, deviation };
const operations = ["union", "difference", "intersection", "wall"] as const;

// Outer operation, then inner. Intervals run along X. The first changing
// operand owns a coincident face, so a covered sibling may contribute no name.
const table: Record<Pair[0], Record<Pair[1], Expected>> = {
  union: {
    union: [[[1, 7]], "ab"],
    difference: [[[1, 4]], "ac"],
    intersection: [[[2, 5]], "ac"],
    wall: "unsupported",
  },
  difference: {
    union: [[[1, 2], [4, 7]], "abc"],
    difference: [[[1, 2]], "ac"],
    intersection: [[[4, 5]], "ac"],
    wall: "unsupported",
  },
  intersection: {
    union: [[[2, 4]], "ac"],
    difference: [[[2, 3]], "abc"],
    intersection: [[[3, 4]], "abc"],
    wall: "unsupported",
  },
  wall: { union: "shell", difference: "unsupported", intersection: "unsupported", wall: "unsupported" },
};

function prepare(input: IAutoMovieSolidCombination): IAutoMovieSolidCombination.IReader {
  const made = AutoMovieGeometrySolid.prepare(input);
  if (!made.success) assert.fail(JSON.stringify(made.errors));
  return made.value;
}

function request(outer: Pair[0], inner: Pair[1]): IAutoMovieSolidCombination {
  const term: IAutoMovieSolidCombination.Term = inner === "wall" ? ref("shell") : { ...innerUnion, type: inner };
  const operands: IAutoMovieSolidCombination["operands"] = inner === "wall"
    ? { shell: { type: "mesh", mesh: prepare({ ...joined, wall }).result.mesh } }
    : joined.operands;
  if (outer === "wall") return { operands, term, wall, deviation };
  return {
    operands: { ...operands, c: box(2, 4) },
    term: { type: outer, children: [term, ref("c")] },
    deviation,
  };
}

const accepted: Pair[] = [];
for (const outer of operations)
  for (const inner of operations)
    if (table[outer][inner] !== "unsupported") accepted.push([outer, inner]);

test("checks every ordered pair of solid operations and keeps separate inputs on refusal", () => {
  for (const outer of operations) {
    for (const inner of operations) {
      const expected = table[outer][inner];
      const input = request(outer, inner);
      const label = outer + " of " + inner;
      if (expected === "unsupported") {
        const bad = AutoMovieGeometrySolid.prepare(input);
        assert.ok(!bad.success, label);
        assert.equal(bad.value.operands, input.operands);
        assert.equal(bad.errors[0]!.kind, "unsupported", label);
        assert.equal(bad.errors[0]!.segments[0], inner === "wall" ? "operands" : "wall");
        continue;
      }
      const { result, contains } = prepare(input);
      const shell = expected === "shell";
      const intervals: readonly Interval[] = shell ? [[1, 7]] : expected[0];
      const names: string = [...new Set(result.ranges.map((r) => r.operand))].sort().join("");
      assert.equal(names, shell ? "ab" : expected[1], label);
      assert.equal(result.components, intervals.length, label);
      assert.equal(result.handles, 0, label);
      const volume = intervals.reduce((v, [lo, hi]) => v + (hi - lo) * 6, 0);
      assert.equal(result.volume, shell ? volume - 5.5 * 1.5 * 2.5 : volume, label);
      for (let x = 0.5; x < 8; x += 1) {
        const inside = intervals.some(([lo, hi]) => lo < x && x < hi);
        assert.equal(contains([x, 0.125, 1]), inside, label);
        assert.equal(contains([x, 1, 1]), inside && !shell, label);
      }
    }
  }
});

const mirror = { scale: { x: -1, y: 1, z: 1 } };
const frame = {
  ...mirror,
  rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  translation: { x: 16, y: 8, z: 4 },
};
const faceUnderFrame: Record<string, string> = {
  "x+": "x-", "x-": "x+", "y+": "z+", "y-": "z-", "z+": "y-", "z-": "y+",
};

function placed(input: IAutoMovieSolidCombination, skipInner: boolean): IAutoMovieSolidCombination {
  const operands: Record<string, IAutoMovieSolidCombination.IBox> = {};
  for (const [name, shape] of Object.entries(input.operands)) {
    assert.equal(shape.type, "box");
    const { min, max } = shape;
    operands[name] = skipInner && name !== "c" ? shape : {
      type: "box",
      min: [16 - max[0], 8 - max[2], 4 + min[1]],
      max: [16 - min[0], 8 - min[2], 4 + max[1]],
    };
  }
  return { ...input, operands };
}

// The fixture lies on a quarter-unit grid. Compare every oriented rectangle
// by its bounds and owner, allowing an opposite diagonal after rotation.
function patches(result: IAutoMovieSolidCombination.IResult, mesh: IAutoMovieMesh = result.mesh, turn: boolean = false): string[] {
  const { indices, positions } = mesh;
  assert.ok(indices);
  const rows: string[] = [];
  for (const { first, count, operand, face } of result.ranges)
    for (let t = first; t < first + count; ++t) {
      const xyz = [0, 1, 2].map((axis) => [0, 1, 2].map((corner) => {
        const value = positions[3 * indices[3 * t + corner]! + axis]! * 4;
        assert.ok(Math.abs(value - Math.round(value)) < 1e-12);
        return Math.round(value);
      }));
      const axis = xyz.findIndex(([a, b, c]) => a === b && b === c);
      assert.ok(axis >= 0);
      const u = xyz[(axis + 1) % 3]!, v = xyz[(axis + 2) % 3]!;
      const area = (u[1]! - u[0]!) * (v[2]! - v[0]!) - (u[2]! - u[0]!) * (v[1]! - v[0]!);
      assert.notEqual(area, 0);
      rows.push([operand, turn ? faceUnderFrame[face] : face, area,
        ...xyz.flatMap((p) => [Math.min(...p), Math.max(...p)])].join("/"));
    }
  assert.equal(rows.length * 3, indices.length);
  return rows.sort();
}

function checkFrame([outer, inner]: Pair): void {
  const input = request(outer, inner);
  const { result, contains } = prepare(input);
  const moved = prepare(placed(input, false));
  const expected = patches(result, transformMesh(result.mesh, frame), true);
  assert.deepEqual(patches(moved.result), expected);
  assert.equal(moved.result.volume, result.volume);
  for (let x = 0.5; x < 8; x += 0.5)
    for (const y of [0.125, 1])
      assert.equal(moved.contains([16 - x, 7, 4 + y]), contains([x, y, 1]));
  const broken = AutoMovieGeometrySolid.prepare(placed(input, true));
  if (broken.success) assert.notDeepEqual(patches(broken.value.result), expected);
  else assert.match(broken.errors[0]!.reason, /empty/);
}

function checkMirrors([outer, inner]: Pair): void {
  const input = request(outer, inner);
  const { result } = prepare(input);
  const once = transformMesh(result.mesh, mirror);
  const twice = transformMesh(once, mirror);
  assert.deepEqual(patches(result, twice), patches(result));
  assert.notDeepEqual(patches(result, { ...once, indices: twice.indices }), patches(result));
  const reflect = (source: IAutoMovieSolidCombination): IAutoMovieSolidCombination => {
    const operands: Record<string, IAutoMovieSolidCombination.IBox> = {};
    for (const [name, shape] of Object.entries(source.operands)) {
      assert.equal(shape.type, "box");
      const { min, max } = shape;
      operands[name] = { type: "box", min: [-max[0], min[1], min[2]], max: [-min[0], max[1], max[2]] };
    }
    return { ...source, operands };
  };
  const reflected = reflect(input);
  const reversed = prepare(reflected).result;
  const ranges = result.ranges.map((row) => ({
    ...row, face: row.face.startsWith("x") ? faceUnderFrame[row.face]! : row.face,
  }));
  assert.deepEqual(patches(reversed), patches({ ...result, ranges }, once));
  assert.deepEqual(prepare(reflect(reflected)).result, result);
}

test("gives a nested term one result under a frame", () => {
  assert.equal(accepted.length, 10);
  for (const pair of accepted) checkFrame(pair);
});

test("returns a nested term after two mirrors", () => {
  for (const pair of accepted) checkMirrors(pair);
});

test("combines a pair free of a union", () => {
  const free = accepted.filter((pair) => pair.every((op) => op === "intersection" || op === "difference"));
  assert.equal(free.length, 4);
  for (const pair of free) {
    checkFrame(pair);
    checkMirrors(pair);
  }
});

test("gives a union one geometry in either order", () => {
  const operands: IAutoMovieSolidCombination["operands"] = { a: box(1, 5), b: { type: "box", min: [3, 1, 1], max: [7, 4, 5] } };
  const a = prepare({ ...joined, operands }).result;
  const b = prepare({ ...joined, operands, term: { type: "union", children: [ref("b"), ref("a")] } }).result;
  assert.equal(a.volume, 4 * 2 * 3 + 4 * 3 * 4 - 2 * 1 * 2);
  assert.deepEqual(patches(a), patches(b));
  const swapped = b.ranges.map((r) => ({ ...r, operand: r.operand === "a" ? "b" : "a" }));
  assert.notDeepEqual(patches(a), patches({ ...b, ranges: swapped }));
});

test("compares edited nested operands and walls with fresh direct builds", () => {
  for (const [outer, inner] of accepted) {
    const input = request(outer, inner);
    const before = prepare(input);
    const changed = outer === "wall"
      ? { ...input, wall: { thickness: 0.5 } }
      : { ...input, operands: { ...input.operands, c: box(2.5, outer === "union" && inner === "union" ? 8 : 4.5) } };
    const changedReader = prepare(changed);
    const direct = AutoMovieGeometrySolid.combine(structuredClone(changed));
    assert.ok(direct.success);
    assert.deepEqual(changedReader.result, direct.value);
    assert.deepEqual(before.result, prepare(structuredClone(input)).result);
    assert.notDeepEqual(patches(changedReader.result), patches(before.result));
    const innerEdit = { ...input, operands: { ...input.operands, b: box(3.5, 7.5) } };
    const edited = prepare(innerEdit);
    const fresh = AutoMovieGeometrySolid.combine(structuredClone(innerEdit));
    assert.ok(fresh.success);
    assert.deepEqual(edited.result, fresh.value);
    assert.deepEqual(prepare(input).result, before.result);
  }
});

test("tests one overlapping pair per separated nested cut at eight and sixteen uses", () => {
  for (const count of [8, 16]) {
    const operands: Record<string, IAutoMovieSolidCombination.IBox> = {};
    const children: IAutoMovieSolidCombination.Term[] = [];
    for (let i = 0; i < count; ++i) {
      operands["base" + i] = box(i * 8, i * 8 + 4);
      operands["cut" + i] = box(i * 8 + 3, i * 8 + 5);
      children.push({ type: "difference", children: [ref("base" + i), ref("cut" + i)] });
    }
    const pairs: string[] = [];
    const combined = prepareSolidCombination({ operands, term: { type: "union", children }, deviation },
      (a, b) => pairs.push(a + "/" + b));
    assert.ok(combined.success);
    assert.equal(combined.value.result.components, count);
    assert.equal(combined.value.result.volume, 18 * count);
    assert.deepEqual(pairs, Array.from({ length: count }, (_, i) => "base" + i + "/cut" + i));
  }
});

test("shares the named operands and one intersection check as nested uses and drawing faces grow", () => {
  let triangles: number = 0;
  for (const count of [8, 16]) {
    const reads = { plate: 0, drill: 0 };
    const operands: IAutoMovieSolidCombination["operands"] = {
      get plate(): IAutoMovieSolidCombination.IBox {
        ++reads.plate;
        return { type: "box", min: [-2, -2, -1], max: [2, 2, 1] };
      },
      get drill(): IAutoMovieSolidCombination.ICylinder {
        ++reads.drill;
        return { type: "cylinder", axis: "z", center: [0, 0, 0], radius: 1, height: 4 };
      },
    };
    const children = Array.from({ length: count }, (): IAutoMovieSolidCombination.IDifference =>
      ({ type: "difference", children: [ref("plate"), ref("drill")] }));
    const pairs: string[][] = [];
    const built = prepareSolidCombination({
      operands, term: { type: "union", children }, deviation: count === 8 ? 0.01 : 0.001,
    }, (a, b) => pairs.push([a, b]));
    if (!built.success) assert.fail(JSON.stringify(built.errors));
    const { result, contains } = built.value;
    assert.deepEqual(reads, { plate: 1, drill: 1 });
    assert.deepEqual(pairs, [["plate", "drill"]]);
    assert.equal(result.handles, 1);
    assert.equal(result.components, 1);
    assert.ok(Math.abs(result.volume - (32 - 2 * Math.PI)) < 1e-12);
    assert.ok(!contains([0, 0, 0]) && contains([1, 0, 0]));
    assert.deepEqual(new Set(result.ranges.map((row) => row.operand)), new Set(["plate", "drill"]));
    const next: number = result.mesh.indices!.length / 3;
    assert.ok(next > 0 && next >= 2 * triangles);
    triangles = next;
  }
});

// Dimensions in millimetres. These signed-distance checks exercise the drawn
// lofts separately from the closed-solid reader's certification below.
function loftPart(
  name: string,
  bottom: number,
  top: number,
  rows: readonly (readonly [number, number])[],
  places: readonly AutoMovieGeometryLoftAssembly.IPlace[] = [],
): AutoMovieGeometryLoftAssembly.IPart {
  return {
    type: "part", name, places,
    sketch: {
      start: [0, bottom, 0], end: [0, top, 0], detail: 2,
      rows: rows.map(([y, r]) => Array.from({ length: 16 }, (_, i): [number, number, number] =>
        [r * cosBinary64(i * Math.PI / 8), y, r * sinBinary64(i * Math.PI / 8)])),
    },
  };
}

test("cuts the stem and only two of the four branches through the joined antler loft", () => {
  const places = [1, -1, 1, -1].map((side, i): AutoMovieGeometryLoftAssembly.IPlace => ({
    origin: [0, 60 * (i + 1), 0], axes: [[0, -side, 0], [side, 0, 0], [0, 0, 1]],
  }));
  const rod = (name: string, radius: number, from: number, to: number, at: AutoMovieGeometryLoftAssembly.IPlace[] = []): AutoMovieGeometryLoftAssembly.IPart =>
    loftPart(name, from - 4, to + 4, Array.from({ length: 21 }, (_, i): [number, number] =>
      [from + (to - from) * i / 20, radius]), at);
  const stem = rod("stem", 20, 4, 296);
  const core = rod("core", 8, -4, 304);
  for (const length of [100, 150]) {
    const tines = rod("tine", 10, 0, length - 4, places);
    const bores = rod("bore", 5, -4, length + 4, places.slice(0, 2));
    const cut = AutoMovieGeometryLoftAssembly.prepareDistance({ type: "difference", radius: 0, children: [
      { type: "union", radius: 0, children: [stem, tines] },
      { type: "union", radius: 0, children: [core, bores] },
    ] });
    const blocked = AutoMovieGeometryLoftAssembly.prepareDistance({ type: "union", radius: 0, children: [
      { type: "difference", radius: 0, children: [stem, core] },
      { type: "difference", radius: 0, children: [tines, bores] },
    ] });
    for (let y: number = 0; y <= 300; y += 2) assert.ok(cut([0, y, 0]) > 0);
    for (const [i, { origin: [, y], axes: [, [side]] }] of places.entries()) {
      assert.ok(blocked([side * 14, y, 0]) < 0);
      if (i < 2) {
        for (let x: number = 0; x <= length; x += 2)
          assert.ok(cut([side * x, y, 0]) > 0);
      } else {
        for (let x: number = 10; x <= length - 4; x += 2)
          assert.ok(cut([side * x, y, 0]) < 0);
      }
      assert.ok(cut([side * length / 2, y, 8]) < 0);
      assert.ok(cut([side * length / 2, y, 12]) > 0);
    }
  }
});

test("certifies twelve offset through holes in the circular courses of a shaker cap", () => {
  for (const neck of [0.02, 0.025]) {
    const stock = (radius: number, height: number): IAutoMovieSolidCombination.ICylinder =>
      ({ type: "cylinder", axis: "y", center: [0, height / 2, 0], radius, height });
    const operands: Record<string, IAutoMovieSolidCombination.ICylinder> = {
      rim: stock(neck, 0.006), shoulder: stock(0.8 * neck, 0.009), crown: stock(0.4 * neck, 0.01),
    };
    const drills = Array.from({ length: 12 }, (_, i) => {
      const angle = i * Math.PI / 6, name = "hole" + i;
      operands[name] = {
        type: "cylinder", axis: "y", radius: 0.001, height: 0.04,
        center: [0.55 * neck * cosBinary64(angle), 0, 0.55 * neck * sinBinary64(angle)],
      };
      return ref(name);
    });
    const input: IAutoMovieSolidCombination = { operands, single: true, deviation, term: {
      type: "difference", children: [
        { type: "union", children: [ref("rim"), ref("shoulder"), ref("crown")] },
        { type: "union", children: drills },
      ],
    } };
    const { result, contains } = prepare(input);
    assert.equal(result.components, 1);
    assert.equal(result.handles, 12);
    const expected = Math.PI * (neck * neck * (0.006 + 0.64 * 0.003 + 0.16 * 0.001) - 12 * 1e-6 * 0.009);
    assert.ok(Math.abs(result.volume - expected) <= expected * 64 * Number.EPSILON);
    assert.deepEqual(prepareMeshSelfContact(result.mesh)(result.mesh.positions).crossings, []);
    assert.deepEqual(new Set(result.ranges.map((row) => row.operand)), new Set(Object.keys(operands)));
    for (const { name } of drills) {
      const [x, , z] = operands[name]!.center;
      for (const y of [0, 0.003, 0.006, 0.009]) {
        assert.ok(!contains([x, y, z]));
        assert.ok(!contains([x + 0.00099, y, z]));
        assert.ok(contains([x + 0.00101, y, z]));
      }
      assert.ok(result.ranges.filter((row) => row.operand === name).every((row) => row.face === "wall"));
    }
    const direct = AutoMovieGeometrySolid.combine(structuredClone(input));
    assert.ok(direct.success);
    assert.deepEqual(direct.value, result);
  }
});

test("keeps twelve separate bores through the shaker dome after a neck edit", () => {
  for (const neck of [20, 25]) {
    const dome = loftPart("cap", 0, 10, [[1, neck], [3, neck], [5, neck * 0.9], [7, neck * 0.7], [9, neck * 0.4]]);
    const places = Array.from({ length: 12 }, (_, i): AutoMovieGeometryLoftAssembly.IPlace => ({
      origin: [0.55 * neck * cosBinary64(i * Math.PI / 6), 0, 0.55 * neck * sinBinary64(i * Math.PI / 6)],
      axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    }));
    const drill = loftPart("drill", -4, 14, [[-2, 1], [2, 1], [6, 1], [10, 1], [12, 1]], places);
    const cap = AutoMovieGeometryLoftAssembly.prepareDistance({ type: "difference", radius: 0, children: [dome, drill] });
    const stock = AutoMovieGeometryLoftAssembly.prepareDistance(dome);
    for (const [i, { origin: [x, , z] }] of places.entries()) {
      assert.ok(stock([x, 4, z]) < 0);
      for (let y: number = 0; y <= 10; ++y) assert.ok(cap([x, y, z]) > 0);
      for (const side of [-1, 1]) {
        assert.ok(cap([x + side * 0.5, 4, z]) > 0);
        assert.ok(cap([x + side * 1.5, 4, z]) < 0);
      }
      const angle: number = (i + 0.5) * Math.PI / 6;
      assert.ok(cap([0.55 * neck * cosBinary64(angle), 4, 0.55 * neck * sinBinary64(angle)]) < 0);
    }
  }
});

// Independent quadrature of a perpendicular crossing. Set z = r sin(t)
// to remove the singular slope at the pole of the smaller cylinder.
function crossing(r: number, radius: number): number {
  let sum: number = 0;
  for (let i: number = 0; i < 64; ++i) {
    const angle: number = (i + 0.5) * Math.PI / 128;
    const z: number = r * sinBinary64(angle), x: number = r * cosBinary64(angle);
    sum += x * x * Math.sqrt(radius * radius - z * z);
  }
  return sum * Math.PI / 16;
}

test("joins the antler and cuts two clear branch bores when the axes are offset", () => {
  for (const length of [0.1, 0.15]) {
    const stem: IAutoMovieSolidCombination.ICylinder = { type: "cylinder", axis: "y", center: [0, 0.15, 0], radius: 0.02, height: 0.3 };
    const operands: Record<string, IAutoMovieSolidCombination.ICylinder> = { stem, bore: { ...stem, radius: 0.008 } };
    const outer = [ref("stem")], holes = [ref("bore")];
    for (const [i, y] of [0.06, 0.12, 0.18, 0.24].entries()) {
      const branch: IAutoMovieSolidCombination.ICylinder = {
        type: "cylinder", axis: "x", center: [(i % 2 ? -1 : 1) * length / 2, y, 0], radius: 0.01, height: length,
      };
      operands["branch" + i] = branch;
      outer.push(ref("branch" + i));
      if (i < 2) {
        operands["hole" + i] = { ...branch, radius: 0.005 };
        holes.push(ref("hole" + i));
      }
    }
    const term: IAutoMovieSolidCombination.IDifference = { type: "difference", children: [
      { type: "union", children: outer }, { type: "union", children: holes },
    ] };
    // Each tine stops at the stem axis and so overlaps by half a crossing.
    const expected: number = Math.PI * (0.0001008 + 0.00035 * length)
      - 2 * crossing(0.01, 0.02) + crossing(0.005, 0.008);
    const direct = AutoMovieGeometrySolid.combine({ operands, term, deviation, single: true });
    if (!direct.success) assert.fail(JSON.stringify(direct.errors));
    assert.equal(direct.value.components, 1);
    assert.equal(direct.value.handles, 3);
    assert.ok(Math.abs(direct.value.volume - expected) <= expected * 128 * Number.EPSILON);
    assert.deepEqual(prepareMeshSelfContact(direct.value.mesh)(direct.value.mesh.positions).crossings, []);
    const owners = new Set(direct.value.ranges.map((row) => row.operand));
    assert.deepEqual(owners, new Set(Object.keys(operands)));
    for (const row of direct.value.ranges)
      if (row.operand.startsWith("hole") || row.operand === "bore") assert.equal(row.face, "wall");

    // Enlarge just one branch bore. The other opening must keep its radius.
    const edited: IAutoMovieSolidCombination = {
      operands: { ...operands, hole0: { ...operands["hole0"]!, radius: 0.006 } }, term, deviation, single: true,
    };
    const changed = prepare(edited);
    const extra = Math.PI * 0.000011 * length - (crossing(0.006, 0.008) - crossing(0.005, 0.008)) / 2;
    assert.ok(Math.abs(changed.result.volume - (expected - extra)) <= expected * 128 * Number.EPSILON);
    assert.ok(!changed.contains([length / 2, 0.06, 0.0055]));
    assert.ok(changed.contains([-length / 2, 0.12, 0.0055]));
    const fresh = AutoMovieGeometrySolid.combine(structuredClone(edited));
    assert.ok(fresh.success);
    assert.deepEqual(changed.result, fresh.value);

    let faces: number = 0;
    for (const uses of [8, 16]) {
      const named: Record<string, IAutoMovieSolidCombination.ICylinder> = {};
      const reads: string[] = [], pairs: string[] = [];
      for (const [id, shape] of Object.entries(operands))
        Object.defineProperty(named, id, { enumerable: true, get() { reads.push(id); return shape; } });
      let visits = 0;
      const repeated: IAutoMovieSolidCombination.IUnion = { type: "union", children: Array.from({ length: uses }, (): IAutoMovieSolidCombination.IDifference => {
        const { children } = structuredClone(term);
        return { type: "difference", get children() { ++visits; return children; } };
      }) };
      const answer = prepareSolidCombination({
        operands: named, term: repeated, single: true, deviation: uses === 8 ? deviation : deviation / 9,
      }, (a, b) => pairs.push([a, b].sort().join("/")));
      if (!answer.success) assert.fail(JSON.stringify(answer.errors));
      const { result, contains } = answer.value;
      assert.equal(result.volume, direct.value.volume);
      assert.equal(result.handles, 3);
      if (uses === 8) assert.deepEqual(result, direct.value);
      else assert.ok(result.mesh.indices!.length >= 2 * faces);
      faces = result.mesh.indices!.length;
      // The two stem cylinders meet each other and the six radial cylinders.
      // Each branch drill also meets its own branch.
      assert.equal(pairs.length, 1 + 2 * 6 + 2);
      assert.equal(new Set(pairs).size, pairs.length);
      for (let y: number = 0; y <= 300; y += 2) assert.ok(!contains([0, y / 1000, 0]));
      for (const [i, y] of [0.06, 0.12, 0.18, 0.24].entries()) {
        const sign: number = i % 2 ? -1 : 1;
        for (let j: number = 0; j <= 50; ++j) {
          const x: number = length * (j / 50);
          assert.equal(contains([sign * x, y, 0]), i >= 2 && x >= 0.008);
        }
        assert.equal(contains([sign * length / 2, y, 0.00499]), i >= 2);
        assert.ok(contains([sign * length / 2, y, 0.005]));
        assert.ok(!contains([sign * length / 2, y, 0.01001]));
      }
      assert.deepEqual(reads.sort(), Object.keys(operands).sort());
      assert.ok(visits <= uses, String(visits));
    }
  }
});
