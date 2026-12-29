import type {
  IAutoMovieMesh,
  IAutoMovieSolidCombination as Solid,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySolid as SolidReader } from "../../geometry/solid/AutoMovieGeometrySolid";
import { transformMesh } from "../mesh-building/transformMesh";
import { prepareSolidCombination } from "./prepareSolidCombination";

type Operation = Exclude<Solid.Term["type"], "operand">;
type Pair = readonly [Operation | "wall", Operation | "wall"];
type Interval = readonly [number, number];
type Expected = readonly [readonly Interval[], string] | "unsupported" | "shell";

const ref = (name: string): Solid.IOperand => ({ type: "operand", name });
const box = (x: number, end: number): Solid.IBox => ({ type: "box", min: [x, 0, 0], max: [end, 2, 3] });
const deviation = 0.00001;
const wall = { thickness: 0.25 };
const innerUnion: Solid.IUnion = { type: "union", children: [ref("a"), ref("b")] };
const joined: Solid = { operands: { a: box(1, 5), b: box(3, 7) }, term: innerUnion, deviation };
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

function prepare(input: Solid): Solid.IReader {
  const made = SolidReader.prepare(input);
  if (!made.success) assert.fail(JSON.stringify(made.errors));
  return made.value;
}

function request(outer: Pair[0], inner: Pair[1]): Solid {
  const term: Solid.Term = inner === "wall" ? ref("shell") : { ...innerUnion, type: inner };
  const operands: Solid["operands"] = inner === "wall"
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
        const bad = SolidReader.prepare(input);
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

function placed(input: Solid, skipInner: boolean): Solid {
  const operands: Record<string, Solid.IBox> = {};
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
function patches(result: Solid.IResult, mesh: IAutoMovieMesh = result.mesh, turn: boolean = false): string[] {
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
  const broken = SolidReader.prepare(placed(input, true));
  if (broken.success) assert.notDeepEqual(patches(broken.value.result), expected);
  else assert.match(broken.errors[0]!.reason, /empty/);
}

function checkMirrors([outer, inner]: Pair): void {
  const { result } = prepare(request(outer, inner));
  const once = transformMesh(result.mesh, mirror);
  const twice = transformMesh(once, mirror);
  assert.deepEqual(patches(result, twice), patches(result));
  assert.notDeepEqual(patches(result, { ...once, indices: twice.indices }), patches(result));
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
  const operands: Solid["operands"] = { a: box(1, 5), b: { type: "box", min: [3, 1, 1], max: [7, 4, 5] } };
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
    const direct = SolidReader.combine(structuredClone(changed));
    assert.ok(direct.success);
    assert.deepEqual(changedReader.result, direct.value);
    assert.deepEqual(before.result, prepare(structuredClone(input)).result);
    assert.notDeepEqual(patches(changedReader.result), patches(before.result));
  }
});

test("tests one overlapping pair per separated nested cut at eight and sixteen uses", () => {
  for (const count of [8, 16]) {
    const operands: Record<string, Solid.IBox> = {};
    const children: Solid.Term[] = [];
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

test("keeps the antler and its two branch bores separate when the axes are offset", () => {
  for (const length of [0.1, 0.15]) {
    const stem: Solid.ICylinder = { type: "cylinder", axis: "y", center: [0, 0.15, 0], radius: 0.02, height: 0.3 };
    const operands: Record<string, Solid.ICylinder> = { stem, bore: { ...stem, radius: 0.008 } };
    const outer = [ref("stem")], holes = [ref("bore")];
    for (const [i, y] of [0.06, 0.12, 0.18, 0.24].entries()) {
      const branch: Solid.ICylinder = {
        type: "cylinder", axis: "x", center: [(i % 2 ? -1 : 1) * length / 2, y, 0], radius: 0.01, height: length,
      };
      operands["branch" + i] = branch;
      outer.push(ref("branch" + i));
      if (i < 2) {
        operands["hole" + i] = { ...branch, radius: 0.005 };
        holes.push(ref("hole" + i));
      }
    }
    const answer = SolidReader.prepare({
      operands, deviation, single: true,
      term: { type: "difference", children: [
        { type: "union", children: outer }, { type: "union", children: holes },
      ] },
    });
    assert.ok(!answer.success);
    assert.equal(answer.value.operands, operands);
    assert.equal(answer.errors[0]!.kind, "undecided");
    assert.match(answer.errors[0]!.reason, /Offset cylinder axes/);
  }
});
