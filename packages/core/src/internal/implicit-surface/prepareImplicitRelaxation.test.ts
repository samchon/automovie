import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IImplicitRegionRings } from "../test/implicit-surface/IImplicitRegionRings";
import { prepareImplicitRelaxation } from "../test/implicit-surface/prepareImplicitRelaxation";
import { prepareTestImplicitRings } from "../test/implicit-surface/prepareTestImplicitRings";

/** Columns and rows of the sheet, its spacing, and the welded column. */
const SIZE: number = 11;
const STEP: number = 0.01;
const WELDED: number = 5;

/** The rings never read the field, so any region stands in. */
const REGION: IAutoMovieImplicitRegion = {
  bounds: [-1, -1, -1, 1, 1, 1],
  radius: 1,
  centres: [0, 0, 0],
  alphas: [1],
  betas: [0, 0, 0],
};

interface ISheet {
  positions: number[];
  indices: number[];
  rings: IImplicitRegionRings;
  /** The vertex at column `i`, row `j`, and its welded copy if any. */
  at(i: number, j: number): number[];
}

interface IRelaxed {
  shift: Map<number, [number, number, number]>;
}

/**
 * A flat sheet in z = 0 of one region, rows at `rows`, columns `STEP` apart.
 * Column `WELDED` is split into two coincident copies: triangles left of it
 * use the originals and triangles right of it the copies, as a UV seam does.
 */
function sheet(rows: readonly number[] = grid()): ISheet {
  const positions: number[] = [];
  for (let j: number = 0; j < SIZE; ++j)
    for (let i: number = 0; i < SIZE; ++i) positions.push(i * STEP, rows[j]!, 0);
  for (let j: number = 0; j < SIZE; ++j) positions.push(WELDED * STEP, rows[j]!, 0);
  const id = (i: number, j: number, right: boolean): number =>
    i === WELDED && right ? SIZE * SIZE + j : j * SIZE + i;
  const indices: number[] = [];
  for (let j: number = 0; j + 1 < SIZE; ++j)
    for (let i: number = 0; i + 1 < SIZE; ++i) {
      const right: boolean = i === WELDED;
      const a: number = id(i, j, right);
      const b: number = id(i + 1, j, right);
      const c: number = id(i, j + 1, right);
      const d: number = id(i + 1, j + 1, right);
      indices.push(a, b, d, a, d, c);
    }
  const ringsOf: ReturnType<typeof prepareTestImplicitRings> = prepareTestImplicitRings({
    regions: [REGION],
    restPositions: positions,
    vertexRegions: new Int32Array(positions.length / 3),
    indices,
  });
  const rings: IImplicitRegionRings | null = ringsOf(0);
  assert.ok(rings !== null);
  return {
    positions,
    indices,
    rings,
    at: (i: number, j: number): number[] =>
      i === WELDED ? [j * SIZE + i, SIZE * SIZE + j] : [j * SIZE + i],
  };
}

function grid(): number[] {
  return Array.from({ length: SIZE }, (_, j: number): number => j * STEP);
}

function relax(
  fixture: ISheet,
  positions: ArrayLike<number>,
  moved: readonly number[],
  shifts: readonly number[],
  budget: (vertex: number) => number = (): number => Infinity,
  reach: readonly number[] = moved.map((): number => Infinity),
): IRelaxed {
  const vertices: number[] = [];
  const displacement: number[] = [];
  prepareImplicitRelaxation(fixture.rings)(
    positions,
    moved,
    shifts,
    reach,
    budget,
    vertices,
    displacement,
  );
  const shift: Map<number, [number, number, number]> = new Map();
  vertices.forEach((v: number, k: number): void => {
    assert.ok(!shift.has(v), `vertex ${v} emitted twice`);
    shift.set(v, [displacement[3 * k]!, displacement[3 * k + 1]!, displacement[3 * k + 2]!]);
  });
  return { shift };
}

/** The same displacement on every vertex of the listed columns and rows. */
function press(
  fixture: ISheet,
  cells: readonly (readonly [number, number])[],
  by: readonly [number, number, number],
): { moved: number[]; shifts: number[] } {
  const moved: number[] = [];
  const shifts: number[] = [];
  for (const [i, j] of cells)
    for (const v of fixture.at(i, j)) {
      moved.push(v);
      shifts.push(by[0], by[1], by[2]);
    }
  return { moved, shifts };
}

function patch(columns: readonly number[], rows: readonly number[]): [number, number][] {
  return columns.flatMap((i: number): [number, number][] => rows.map((j: number): [number, number] => [i, j]));
}

function asMap(moved: readonly number[], shifts: readonly number[]): Map<number, [number, number, number]> {
  return new Map(moved.map((v: number, k: number): [number, [number, number, number]] => [
    v,
    [shifts[3 * k]!, shifts[3 * k + 1]!, shifts[3 * k + 2]!],
  ]));
}

function corner(
  positions: ArrayLike<number>,
  shift: Map<number, [number, number, number]>,
  v: number,
): [number, number, number] {
  const d: [number, number, number] = shift.get(v) ?? [0, 0, 0];
  return [positions[3 * v]! + d[0], positions[3 * v + 1]! + d[1], positions[3 * v + 2]! + d[2]];
}

function normal(
  positions: ArrayLike<number>,
  shift: Map<number, [number, number, number]>,
  indices: readonly number[],
  t: number,
): [number, number, number] {
  const a = corner(positions, shift, indices[t]!);
  const b = corner(positions, shift, indices[t + 1]!);
  const c = corner(positions, shift, indices[t + 2]!);
  const u: number[] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const w: number[] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

/** Triangles the relaxation turns over against the skin while the projection kept them. */
function folds(
  fixture: ISheet,
  positions: ArrayLike<number>,
  projected: Map<number, [number, number, number]>,
  relaxed: Map<number, [number, number, number]>,
): number {
  let count: number = 0;
  for (let t: number = 0; t < fixture.indices.length; t += 3) {
    const skin = normal(positions, new Map(), fixture.indices, t);
    if (
      dot(skin, normal(positions, projected, fixture.indices, t)) > 0 &&
      !(dot(skin, normal(positions, relaxed, fixture.indices, t)) > 0)
    )
      ++count;
  }
  return count;
}

/** The largest relative edge change from the skin. */
function strain(
  fixture: ISheet,
  positions: ArrayLike<number>,
  shift: Map<number, [number, number, number]>,
): number {
  let worst: number = 0;
  for (let t: number = 0; t < fixture.indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = fixture.indices[t + k]!;
      const b: number = fixture.indices[t + ((k + 1) % 3)]!;
      const pa = corner(positions, new Map(), a);
      const pb = corner(positions, new Map(), b);
      const qa = corner(positions, shift, a);
      const qb = corner(positions, shift, b);
      const before: number = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
      const after: number = Math.hypot(qb[0] - qa[0], qb[1] - qa[1], qb[2] - qa[2]);
      worst = Math.max(worst, Math.abs(after / before - 1));
    }
  return worst;
}

/** Each vertex's ring count from the pressed cells over the welded sheet. */
function ringOf(fixture: ISheet, cells: readonly (readonly [number, number])[]): Map<number, number> {
  const { rings } = fixture;
  const slotOf = (v: number): number => rings.slots[rings.vertices.indexOf(v)]!;
  const depth: Int32Array = new Int32Array(rings.memberOffsets.length - 1).fill(-1);
  let frontier: number[] = [];
  for (const [i, j] of cells) {
    const s: number = slotOf(fixture.at(i, j)[0]!);
    if (depth[s] === -1) frontier.push(s);
    depth[s] = 0;
  }
  for (let ring: number = 1; frontier.length > 0; ++ring) {
    const next: number[] = [];
    for (const s of frontier)
      for (let k: number = rings.neighbourOffsets[s]!; k < rings.neighbourOffsets[s + 1]!; ++k) {
        const m: number = rings.neighbours[k]!;
        if (depth[m] !== -1) continue;
        depth[m] = ring;
        next.push(m);
      }
    frontier = next;
  }
  const out: Map<number, number> = new Map();
  for (const v of rings.vertices) out.set(v, depth[slotOf(v)]!);
  return out;
}

function turn(axis: readonly number[], angle: number): IAutoMovieQuaternion {
  const length: number = Math.hypot(axis[0]!, axis[1]!, axis[2]!);
  const s: number = Math.sin(angle / 2) / length;
  return { x: axis[0]! * s, y: axis[1]! * s, z: axis[2]! * s, w: Math.cos(angle / 2) };
}

function rotate(q: IAutoMovieQuaternion, p: readonly number[]): [number, number, number] {
  const tx: number = 2 * (q.y * p[2]! - q.z * p[1]!);
  const ty: number = 2 * (q.z * p[0]! - q.x * p[2]!);
  const tz: number = 2 * (q.x * p[1]! - q.y * p[0]!);
  return [
    p[0]! + q.w * tx + (q.y * tz - q.z * ty),
    p[1]! + q.w * ty + (q.z * tx - q.x * tz),
    p[2]! + q.w * tz + (q.x * ty - q.y * tx),
  ];
}

describe("prepareImplicitRelaxation", (): void => {
  test("welds coincident vertices into interior slots and marks only the open border", (): void => {
    const fixture: ISheet = sheet();
    const { rings } = fixture;
    assert.equal(rings.memberOffsets.length - 1, SIZE * SIZE);
    assert.equal(rings.vertices.length, SIZE * SIZE + SIZE);
    for (let j: number = 0; j < SIZE; ++j) {
      const [original, copy] = fixture.at(WELDED, j);
      const s: number = rings.slots[rings.vertices.indexOf(original!)]!;
      assert.equal(rings.slots[rings.vertices.indexOf(copy!)], s);
      assert.deepEqual(
        [...rings.members.subarray(rings.memberOffsets[s]!, rings.memberOffsets[s + 1]!)],
        [original, copy],
      );
    }
    for (let j: number = 0; j < SIZE; ++j)
      for (let i: number = 0; i < SIZE; ++i) {
        const s: number = rings.slots[rings.vertices.indexOf(j * SIZE + i)]!;
        const edge: boolean = i === 0 || j === 0 || i === SIZE - 1 || j === SIZE - 1;
        assert.equal(rings.border[s], edge ? 1 : 0, `slot at ${i}, ${j}`);
        const around: number[] = [
          ...rings.neighbours.subarray(rings.neighbourOffsets[s]!, rings.neighbourOffsets[s + 1]!),
        ];
        if (!edge) assert.equal(around.length, 6, `slot at ${i}, ${j}`);
        for (const m of around)
          assert.ok(
            rings.neighbours
              .subarray(rings.neighbourOffsets[m]!, rings.neighbourOffsets[m + 1]!)
              .includes(s),
          );
      }
    const loose: ReturnType<typeof prepareTestImplicitRings> = prepareTestImplicitRings({
      regions: [REGION],
      restPositions: fixture.positions,
      vertexRegions: new Int32Array(fixture.positions.length / 3),
    });
    assert.equal(loose(0), null);
  });

  test("moves nothing when the projection moved nothing", (): void => {
    const fixture: ISheet = sheet();
    assert.equal(relax(fixture, fixture.positions, [], []).shift.size, 0);
  });

  test("eases a press out over three rings, keeping every exit, the weld, the border and the orientation", (): void => {
    const fixture: ISheet = sheet();
    const cells: [number, number][] = patch([4, 5, 6], [4, 5, 6]);
    const { moved, shifts } = press(fixture, cells, [0, 0, -0.002]);
    const projected = asMap(moved, shifts);
    const { shift } = relax(fixture, fixture.positions, moved, shifts);
    for (const [v, d0] of projected) {
      const d = shift.get(v);
      assert.ok(d !== undefined);
      const length: number = Math.hypot(...d0);
      assert.ok(dot(d, d0) / length >= length - 1e-15, `vertex ${v} lost its exit`);
    }
    const ring: Map<number, number> = ringOf(fixture, cells);
    const sums: number[] = [0, 0, 0, 0];
    const counts: number[] = [0, 0, 0, 0];
    for (const [v, d] of shift) {
      const r: number = ring.get(v)!;
      assert.ok(r <= 3, `vertex ${v} moved ${r} rings out`);
      sums[r] = sums[r]! + Math.hypot(...d);
      counts[r] = counts[r]! + 1;
    }
    const means: number[] = sums.map((sum: number, r: number): number => sum / counts[r]!);
    assert.ok(means[1]! > means[2]! && means[2]! > means[3]! && means[3]! > 0, `${means}`);
    for (let j: number = 0; j < SIZE; ++j) {
      const [original, copy] = fixture.at(WELDED, j);
      assert.deepEqual(shift.get(original!), shift.get(copy!));
    }
    for (const v of shift.keys()) {
      const x: number = fixture.positions[3 * v]!;
      const y: number = fixture.positions[3 * v + 1]!;
      assert.ok(x > 0 && y > 0 && x < (SIZE - 1) * STEP && y < (SIZE - 1) * STEP, `border vertex ${v} moved`);
    }
    assert.equal(folds(fixture, fixture.positions, projected, shift), 0);
    assert.ok(strain(fixture, fixture.positions, shift) < strain(fixture, fixture.positions, projected));
  });

  test("moves no vertex past its seam budget or a pressed vertex past its exit", (): void => {
    const fixture: ISheet = sheet();
    const cells: [number, number][] = patch([4, 5, 6], [4, 5]);
    const { moved, shifts } = press(fixture, cells, [0, 0, -0.004]);
    // Half the distance to the left border, as a seam there would allow.
    const budget = (v: number): number => 0.05 * fixture.positions[3 * v]!;
    const bounded = relax(fixture, fixture.positions, moved, shifts, budget).shift;
    const free = relax(fixture, fixture.positions, moved, shifts).shift;
    const pressed: Set<number> = new Set(moved);
    let binding: number = 0;
    for (const [v, d] of bounded) {
      const limit: number = pressed.has(v) ? Math.max(budget(v), 0.004) : budget(v);
      assert.ok(Math.hypot(...d) <= limit * (1 + 1e-12), `vertex ${v} past its budget`);
      if (Math.hypot(...free.get(v)!) > limit) ++binding;
    }
    assert.ok(binding > 0, "the budget must bind somewhere");
  });

  test("moves a pressed vertex no farther than the projection's reach", (): void => {
    const fixture: ISheet = sheet();
    // A shallow middle amid a deep press: easing would lift the middle.
    const deep: [number, number][] = patch([4, 5, 6], [4, 5, 6]).filter(([i, j]): boolean => i !== 5 || j !== 5);
    const around = press(fixture, deep, [0, 0, -0.004]);
    const middle = press(fixture, [[5, 5]], [0, 0, -0.001]);
    const moved: number[] = [...around.moved, ...middle.moved];
    const shifts: number[] = [...around.shifts, ...middle.shifts];
    const free = relax(fixture, fixture.positions, moved, shifts).shift;
    const held = relax(fixture, fixture.positions, moved, shifts, undefined, [
      ...around.moved.map((): number => Infinity),
      ...middle.moved.map((): number => 0.0015),
    ]).shift;
    for (const v of middle.moved) {
      assert.ok(Math.hypot(...free.get(v)!) > 0.0015, `vertex ${v} must lift without a reach`);
      const d = held.get(v)!;
      assert.ok(Math.hypot(...d) <= 0.0015 * (1 + 1e-12), `vertex ${v} past its reach`);
      assert.ok(-d[2] >= 0.001 - 1e-15, `vertex ${v} lost its exit`);
    }
  });

  test("returns a slivered border triangle to the projection instead of folding it", (): void => {
    // Row 1 lies 0.1 mm off the border row, so easing a pull towards the
    // border would push it across.
    const rows: number[] = grid().map((y: number, j: number): number => (j === 0 ? 0 : y - STEP + 1e-4));
    const fixture: ISheet = sheet(rows);
    const cells: [number, number][] = patch([4, 5, 6], [3]);
    const { moved, shifts } = press(fixture, cells, [0, -0.008, 0]);
    const projected = asMap(moved, shifts);
    const { shift } = relax(fixture, fixture.positions, moved, shifts);
    assert.equal(folds(fixture, fixture.positions, projected, shift), 0);
    assert.ok(strain(fixture, fixture.positions, shift) <= strain(fixture, fixture.positions, projected));
    for (const v of fixture.at(5, 1)) assert.equal(shift.get(v), undefined);
    for (const v of fixture.at(5, 2)) assert.ok(Math.hypot(...shift.get(v)!) > 1e-4);
  });

  test("commutes with rigid motions and mirroring", (): void => {
    const fixture: ISheet = sheet();
    const cells: [number, number][] = [...patch([4, 5, 6], [4, 5]), [7, 4]];
    const { moved, shifts } = press(fixture, cells, [0.001, -0.0005, -0.002]);
    const reference = relax(fixture, fixture.positions, moved, shifts).shift;
    assert.ok(reference.size > moved.length);

    const q: IAutoMovieQuaternion = turn([1, 2, 3], 0.7);
    const offset: number[] = [0.3, -0.2, 0.5];
    const carried: number[] = [];
    for (let k: number = 0; k < fixture.positions.length; k += 3) {
      const p = rotate(q, fixture.positions.slice(k, k + 3));
      carried.push(p[0] + offset[0]!, p[1] + offset[1]!, p[2] + offset[2]!);
    }
    const turned: number[] = [];
    for (let k: number = 0; k < shifts.length; k += 3) turned.push(...rotate(q, shifts.slice(k, k + 3)));
    const moving = relax(fixture, carried, moved, turned).shift;

    const mirrored: number[] = fixture.positions.map((x: number, k: number): number => (k % 3 === 0 ? -x : x));
    const flipped: number[] = shifts.map((x: number, k: number): number => (k % 3 === 0 ? -x : x));
    const mirror = relax(fixture, mirrored, moved, flipped).shift;

    assert.deepEqual([...moving.keys()].sort(), [...reference.keys()].sort());
    assert.deepEqual([...mirror.keys()].sort(), [...reference.keys()].sort());
    for (const [v, d] of reference) {
      const expected = rotate(q, d);
      const got = moving.get(v)!;
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(Math.abs(got[k]! - expected[k]!) <= 1e-15, `vertex ${v} under the rigid motion`);
        assert.ok(Math.abs(mirror.get(v)![k]! - (k === 0 ? -d[k]! : d[k]!)) === 0, `vertex ${v} under the mirror`);
      }
    }
  });
});
