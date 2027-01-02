import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { packSurfaceGapTriangles } from "../surface-gap/packSurfaceGapTriangles";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import { countArrayElements } from "../test/countArrayElements";
import { boxCorners } from "../vectors/vector3";
import { prepareWrapSurroundings } from "./prepareWrapSurroundings";
import { restOnSupport } from "./restOnSupport";

/** A cube of one metre whose top lies `under` metres below the bar along X. */
const cube = (under: number): ISurfaceGapBody => prepareSurfaceGap({
  kind: "points", radius: 0, disc: null,
  parts: [boxCorners({ x: -0.5, y: -1 - under, z: -0.5 }, { x: 0.5, y: -under, z: 0.5 })],
}).value!;

/** A gap to the picometre, since a distance is found by a search. */
const rounded = (gap: number): number => Math.round(gap * 1e12) / 1e12;

test("wrap preparation reads each core once and excludes overlapping balls with separated boxes", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const point = prepareSurfaceGap({ kind: "points", parts: [[origin]], radius: 0, disc: null }).value!;
  for (const count of [8, 16]) {
    const visits: number[] = [];
    const bodies = Array.from({ length: count }, (_, index) => {
      const support = cube(index === count - 1 ? 0.25 : 0.5);
      return { ...support, cores: new Proxy(support.cores!, {
        get(target, key) {
          if (key === "0") visits.push(index);
          return Reflect.get(target, key, target);
        },
      }) };
    });
    const around = prepareWrapSurroundings(bodies);
    assert.deepEqual(visits, bodies.map((_, i) => i));
    const work = createSurfaceGapWorkspace([...bodies, point]);
    const gap = createSurfaceGap();
    visits.length = 0;
    const direct: number[] = [];
    for (const body of bodies)
      if (readSurfaceGap(body, frame, point, frame, 0.375, work, gap)) direct.push(rounded(gap.distance));
    assert.deepEqual(direct, [0.25]);
    assert.equal(visits.length, count);
    visits.length = 0;
    const actual: number[] = [];
    around.meet(() => origin, () => origin, 0.375, (distance) => actual.push(rounded(distance)));
    assert.deepEqual(actual, direct);
    assert.deepEqual(visits, [count - 1]);
  }
});

test("wrap candidates retain disc and ground bounds despite stale external hints", () => {
  const coin = prepareSurfaceGap({
    kind: "points", parts: [[{ x: 0, y: 0, z: 0 }]], radius: 0,
    disc: { axis: { x: 0, y: 1, z: 0 }, radius: 1 },
  }).value!;
  const ground = packSurfaceGapTriangles(
    Float64Array.of(-1, 0, -1, 0, 0, 1, 1, 0, -1),
    { holds: "ground", floor: 0, spread: 0, seeds: Float64Array.of(0, 0, 0) },
  );
  const stale = { ...coin, hasDisc: false };
  const { index } = prepareWrapSurroundings([coin, cube(0.5), ground, stale]);
  // Below the disc and triangle planes but inside their enclosing balls.
  // The cube ends at -0.5 and its tighter box excludes this segment.
  const hits: number[] = [];
  let cursor = 0;
  for (;;) {
    cursor = index.next(cursor, 0, -0.25, 0, 0.25, -0.25, 0, 0.125);
    if (cursor < 0) break;
    hits.push(index.body(cursor));
    ++cursor;
  }
  assert.deepEqual(hits, [0, 2, 3]);
});

test("wrap bounds include growth and equality across nested and repeated reads", () => {
  const ball = prepareSurfaceGap({
    kind: "points", parts: [[{ x: 0, y: -1, z: 0 }]], radius: 0.75, disc: null,
  }).value!;
  const around = prepareWrapSurroundings([ball, cube(0.5)]);
  const point = () => ({ x: 0, y: 0, z: 0 });
  const first = around.index.next(0, 0, 0, 0, 0, 0, 0, 0.25);
  assert.ok(first >= 0);
  assert.equal(around.index.body(first), 0);
  assert.equal(around.index.next(first + 1, 0, 0, 0, 0, 0, 0, 0.25), -1);
  const gaps: number[] = [];
  const read = (limit: number) => around.meet(point, point, limit, (gap) => gaps.push(rounded(gap)));
  read(0.25);
  assert.deepEqual<number[]>(gaps, []);
  around.meet(point, point, 1, (gap) => {
    gaps.push(rounded(gap));
    if (gaps.length === 1) read(0.375);
  });
  assert.deepEqual(gaps, [0.25, 0.25, 0.5]);
  gaps.length = 0;
  read(1);
  assert.deepEqual(gaps, [0.25, 0.5]);
});

test("wrapping prunes distant faces before exact projection of a point bar", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const transform = { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const bar = prepareSurfaceGap({ kind: "points", parts: [[origin]], radius: 0, disc: null }).value!;
  const sheet = (faces: number[][]) => prepareSurfaceGap({
    kind: "mesh", id: "sheet", material: "wood", closed: false, transform,
    positions: Float64Array.from(faces.flat()),
    indices: Uint32Array.from({ length: 3 * faces.length }, (_, i) => i),
  }).value!;
  for (const n of [16, 32]) {
    const faces = Array.from({ length: n }, (_, i) => {
      const x = i * 8;
      return [x - 1, -1, 0, x + 1, -1, 0, x, 1, 0];
    });
    const tree = sheet(faces);
    const direct = faces.map((face) => sheet([face]));
    let nodes = 0;
    const indexed = {
      ...tree,
      nodes: new Proxy(tree.nodes, {
        get(target, key) {
          if (typeof key === "string" && Number(key) % 8 === 7) ++nodes;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const work = createSurfaceGapWorkspace([bar, indexed, ...direct]);
    let tests = 0, exact = 0, certified = false;
    // Each point/triangle query clears the flag once. Only an exact
    // projection sets it again, including on a strict cutoff rejection.
    Object.defineProperty(work.separation, "certified", {
      get: () => certified,
      set(value: boolean) {
        if (value) ++exact;
        else ++tests;
        certified = value;
      },
    });
    const around = prepareWrapSurroundings([indexed]);
    for (const x of [0, 8 * (n - 1), 0]) {
      const point = { x, y: 0, z: 0.25 };
      for (const within of [0.25, 0.5]) {
        const read = (body: ISurfaceGapBody) => {
          const out = createSurfaceGap();
          return readSurfaceGap(bar, { ...transform, position: point }, body, transform, within, work, out)
            ? out : null;
        };
        tests = exact = 0;
        const hits = direct.map(read).filter((gap) => gap !== null);
        assert.equal(tests, n);
        assert.equal(exact, n);
        assert.deepEqual(hits.map((gap) => gap.distance), within === 0.25 ? [] : [0.25]);
        nodes = tests = exact = 0;
        assert.deepEqual(read(indexed), hits[0] ?? null);
        const passes = within === 0.25 ? 1 : 2;
        assert.ok(nodes <= passes * (1 + Math.log2(n / 4)), `visited ${nodes} nodes`);
        assert.ok(tests <= 4 * passes && exact <= tests, `tested ${tests} faces, ${exact} exact`);
        const gaps: number[] = [];
        around.meet(() => point, () => point, within, (gap) => gaps.push(gap));
        assert.deepEqual(gaps, hits.map((gap) => gap.distance));
      }
    }
  }
});

test("a wrap sees a mesh bound in its link while the index keeps local corners", (): void => {
  const sheet = prepareSurfaceGap({
    kind: "mesh", id: "sheet", material: "wood", closed: false,
    transform: { position: { x: 32, y: 0, z: 0 }, rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 } },
    positions: Float64Array.of(-1, -1, 0, 1, -1, 0, 0, 1, 0),
    indices: Uint32Array.of(0, 1, 2),
  }).value!;
  const point = { x: 32.25, y: 0, z: 0 };
  const gaps: number[] = [];
  prepareWrapSurroundings([sheet]).meet(() => point, () => point, 0.5, (value) => gaps.push(value));
  assert.deepEqual(gaps, [0.25]);
});

test("a bar is read and laid once for all parts that leave its ends where they are", (): void => {
  const readsOf = (unders: readonly number[]): { reads: number; gaps: number[] } => {
    let reads: number = 0;
    const from: IAutoMovieVector3 = { get x() { ++reads; return -1; }, y: 0, z: 0 };
    const to: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const gaps: number[] = [];
    prepareWrapSurroundings(unders.map(cube)).meet(() => from, () => to, 1, (gap) => gaps.push(gap));
    return { reads, gaps };
  };
  const [one, four] = [readsOf([0.25]), readsOf([0.25, 0.5, 0.25, 0.75])];
  assert.deepEqual([one, four].map(({ gaps }) => gaps.map(rounded)), [[0.25], [0.25, 0.5, 0.25, 0.75]]);
  assert.equal(four.gaps[2], four.gaps[0]);
  // Unpacking the bar ends once means further parts read no extra end coordinates.
  assert.equal(four.reads, one.reads);
});

test("a bar whose end is moved by what it hears is measured at its new place from the next part on", (): void => {
  const ends: [IAutoMovieVector3, IAutoMovieVector3] = [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
  const gaps: number[] = [];
  prepareWrapSurroundings([0.25, 0.25, 0.25].map(cube)).meet(() => ends[0], () => ends[1], 1, (gap) => {
    gaps.push(gap);
    if (gaps.length === 1) for (const i of [0, 1] as const) ends[i] = { ...ends[i], y: 0.5 };
  });
  assert.deepEqual(gaps.map(rounded), [0.25, 0.75, 0.75]);
});

test("meet reuses a preallocated bar body without allocating typed arrays per bar", (): void => {
  const around = prepareWrapSurroundings([0.25, 0.5, 0.75].map(cube));
  const a: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const b: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const gaps: number[] = [];
  const elements: number = countArrayElements(() => {
    around.meet(() => a, () => b, 1, (gap) => gaps.push(gap));
    around.meet(() => a, () => a, 1, (gap) => gaps.push(gap));
  });
  assert.equal(gaps.length, 6);
  // Pre-fix prepareSurfaceGap allocated 101 typed-array elements across 2 bars; reusing the bar body eliminates all bar allocations.
  assert.ok(elements <= 18, `expected <= 18 typed-array elements across 2 meets, got ${elements}`);
});

test("restOnSupport passes a finite within radius so sphere culling prunes distant bodies", (): void => {
  const seenWithin: number[] = [];
  const near = restOnSupport(
    { x: 0, y: 0.1, z: 0 },
    {
      ball: { centre: { x: 0, y: 0, z: 0 }, radius: 10 },
      meet: (a, _b, within, hear) => {
        seenWithin.push(within);
        const p: IAutoMovieVector3 = a();
        if (p.y < within) hear(p.y, { x: 0, y: 1, z: 0 }, { x: p.x, y: 0, z: p.z });
      },
    },
    0.25,
    1e-4,
  );
  assert.ok(Math.abs(near.point.y - 0.25) < 1e-9);
  assert.ok(
    seenWithin.every((w) => Number.isFinite(w) && w <= 0.25 + 1e-4 + 1e-12),
    `expected finite radius-bounded within, got ${seenWithin}`,
  );

  // Floating anchor farther than radius still finds the nearest surface normal with a finite ball-bounded within.
  const farWithin: number[] = [];
  const around = prepareWrapSurroundings([cube(0)]);
  const floating = restOnSupport(
    { x: 0, y: 3, z: 0 },
    {
      ball: around.ball,
      meet: (a, b, within, hear) => {
        farWithin.push(within);
        around.meet(a, b, within, hear);
      },
    },
    0.25,
    1e-4,
  );
  assert.deepEqual(floating.point, { x: 0, y: 3, z: 0 });
  assert.ok(Math.abs(floating.out.y - 1) < 1e-9);
  assert.ok(
    farWithin.every((w) => Number.isFinite(w)),
    `expected finite within for floating anchor, got ${farWithin}`,
  );
});
