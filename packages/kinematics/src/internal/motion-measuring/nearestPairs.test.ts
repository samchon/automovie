import type { IAutoMovieRigidTransform } from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { nearestPairs } from "./nearestPairs";
import { seenSeconds } from "./seenSeconds";

test("nearest pairs retain all tied witnesses in order under changing translations and independent turns", (): void => {
  const work: [number, number, number, number][] = [];
  for (const n of [32, 64]) {
    const links = Array.from({ length: 2 * n }, (_, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `solid-${i}`, material: "steel", kind: "box",
        halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
        transform: {
          position: { x: 0, y: (i % n) * 0.25, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      }],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
    for (let a = 0; a < n; ++a)
      for (let b = n; b < 2 * n; ++b)
        pairs.push({ type: "apart", a, b, gap: 0 });
    let bounds: number = 0;
    const choose = nearestPairs(prepared.value, pairs.map(({ a, b, ...rest }) => ({
      ...rest, a, get b(): number { ++bounds; return b; },
    })));
    const preparation: number = bounds;
    assert.equal(preparation, pairs.length);
    bounds = 0;
    const read = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
    const check = (second: number, turn: boolean): number => {
      const placed = links.map((_, i): IAutoMovieRigidTransform => ({
        position: {
          x: i < n ? 0.5 * second : turn ? 0.0625 : 1 + 1.5 * second,
          y: (i % n) * 0.25 + (turn && i >= n ? 1.5 : 0), z: 0,
        },
        rotation: turn && i >= n
          ? { x: 0, y: 0, z: 1, w: 0 }
          : { x: 0, y: 0, z: 0, w: 1 },
      }));
      const places = Float64Array.from(placed.flatMap(({ position: p, rotation: q }) =>
        [p.x, p.y, p.z, q.x, q.y, q.z, q.w]));
      const selected = choose(placed);
      const all = read(places);
      const kept = read(places, undefined, selected);
      assert.ok(all.success && kept.success);
      const closest = Math.min(...all.value.map(({ distance }) => distance));
      assert.deepEqual(
        kept.value.filter(({ distance }) => distance === closest),
        all.value.filter(({ distance }) => distance === closest),
      );
      assert.deepEqual(kept.value, selected?.map((i) => all.value[i]!) ?? all.value);
      return kept.value.length;
    };
    const seconds = seenSeconds({ start: 0, end: 1 }, []);
    const total = seconds.reduce((sum, second) => sum + check(second, false), 0);
    work.push([n, seconds.length, bounds, total]);
    console.info({ linksPerBody: n, samples: seconds.length, preparation, exhaustive: seconds.length * pairs.length, bounds, selected: total });
    // At most four rows on each side of a box can be within the full span's two metres,
    // plus the pairs that validate the first row and the first column.
    assert.ok(total <= 11 * n * seconds.length, `${n} links needed ${total} pairs`);
    check(0, true);
    check(0.125, true);
    check(1, true);
    check(0, false);
  }
  // Nine columns in the widest axial window plus the first row and column.
  // In three dimensions, the 2 m separation and two ball diameters reach
  // less than 1.5 m across the rows, i.e. at most two neighbours each way.
  for (const [n, samples, bounds, exact] of work)
    assert.ok(bounds <= 11 * n * samples && exact <= 7 * n * samples, JSON.stringify(work));
});

test("odd sparse and dense rows retain ordered witnesses across reversals and omitted links", (): void => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const work: [number, number, number][] = [];
  for (const n of [3, 31, 63]) {
    const links = Array.from({ length: 2 * n }, (_, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null, solids: [{
        id: `sphere-${i}`, material: "steel", kind: "sphere", radius: 0.125,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation },
      }],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
    for (let a = 0; a < n; ++a)
      for (let b = n; b < 2 * n; ++b)
        if (a !== b - n) pairs.push({ type: "apart", a, b, gap: 0 });
    let bounds: number = 0;
    const choose = nearestPairs(prepared.value, pairs.map(({ a, b, ...rest }) => ({
      ...rest, a, get b(): number { ++bounds; return b; },
    })));
    const read = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
    const containment = nearestPairs(prepared.value, pairs.map((pair) => ({ ...pair, type: "inside" })));
    const surface = nearestPairs({
      ...prepared.value, cores: prepared.value.cores.map((row, i) => i === 0 ? [null] : row),
    }, pairs);
    const check = (first: number, second: number, shuffled: boolean): void => {
      const frames: IAutoMovieRigidTransform[] = links.map((_, i) => {
        const j: number = shuffled ? (i * 2) % n : i % n;
        const z: number = (j - (n - 1) / 2) * (i < n ? first : second);
        return { position: { x: i < n ? 0 : 0.125, y: 0, z }, rotation };
      });
      const places: Float64Array = Float64Array.from(frames.flatMap(({ position: p }) =>
        [p.x, p.y, p.z, 0, 0, 0, 1]));
      bounds = 0;
      const selected = choose(frames);
      assert.equal(containment(frames), undefined);
      assert.equal(surface(frames), undefined);
      const full = read(places);
      const kept = read(places, undefined, selected);
      assert.ok(full.success && kept.success);
      const least: number = Math.min(...full.value.map(({ distance }) => distance));
      assert.deepEqual(kept.value.filter(({ distance }) => distance === least),
        full.value.filter(({ distance }) => distance === least));
      assert.deepEqual(kept.value, selected?.map((i) => full.value[i]!) ?? full.value);
      if (selected) {
        const seen: Set<number> = new Set();
        const required: number[] = [];
        for (const [i, { a, b }] of pairs.entries()) {
          if (!seen.has(a) || !seen.has(b)) required.push(i);
          seen.add(a);
          seen.add(b);
        }
        assert.ok(selected.every((i, j) => j === 0 || i > selected[j - 1]!));
        assert.ok(required.every((i) => selected.includes(i)));
      }
      if (first === 0 || shuffled) assert.ok(bounds <= pairs.length);
      if (first === 0) assert.equal(selected, undefined);
      if (!shuffled && first !== 0) work.push([n, bounds, kept.value.length]);
    };
    check(4, -4, false);
    check(-4, -4, false);
    check(0, 0, false);
    check(4, 4, true);
    check(-4, 4, false);
  }
  // The first row spans every other column. Its closest pair is at most one
  // column apart, so only that column and its two neighbours can remain.
  for (const [n, bounds, exact] of work)
    assert.ok(bounds <= 5 * n && exact <= 5 * n, JSON.stringify(work));
});

test("unresolved squared lengths retain every tied signed reading", (): void => {
  const h: number = 8.682651365176084e-165;
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const frames = [0, 32 * h, h, 36 * h].map((y) => ({ position: { x: 0, y, z: 0 }, rotation }));
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: frames.map((_, i) => ({
      parent: -1, line: null, solids: [{
        id: `sphere-${i}`, material: "steel", kind: "sphere", radius: h / 64,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation },
      }],
    })),
  });
  assert.ok(prepared.success);
  const pairs = [0, 1].flatMap((a) => [2, 3].map((b) => ({ type: "apart" as const, a, b, gap: 0 })));
  const places: Float64Array = Float64Array.from(frames.flatMap(({ position: p }) => [0, p.y, 0, 0, 0, 0, 1]));
  const read = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
  const selected = nearestPairs(prepared.value, pairs)(frames);
  const full = read(places);
  const kept = read(places, undefined, selected);
  assert.ok(full.success && kept.success);
  const least: number = Math.min(...full.value.map(({ distance }) => distance));
  // Centre gaps of 1, 36, 31 and 4 units minus the two radii.
  for (const [i, length] of [1, 36, 31, 4].entries())
    assert.equal(full.value[i]!.distance / h, length - 1 / 32);
  assert.deepEqual(kept.value.filter(({ distance }) => distance === least),
    full.value.filter(({ distance }) => distance === least));
});

test("compound links retain every nearest witness when the core gap squares away", (): void => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const pairs = [0, 1].flatMap((a) => [2, 3].map((b) => ({ type: "apart" as const, a, b, gap: 0 })));
  const work: { scale: number; expected: number[]; actual: number[] }[] = [];
  for (const h of [1, 8.682651365176084e-165]) {
    // The enclosing radii are much larger than the gap. The last two
    // facing cores are four units apart even though their centres differ
    // by two radii and four units.
    const span: number = 17_179_869_184 * h;
    const frames = [0, 3 * span, h, 5 * span + 4 * h].map((y) => ({
      position: { x: 0, y, z: 0 }, rotation,
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: frames.map((_, i) => ({
        parent: -1, line: null,
        solids: (i % 2 === 0 ? [0] : [-span, span]).map((y, j) => ({
          id: `ball-${i}-${j}`, material: "steel", kind: "sphere", radius: h / 64,
          transform: { position: { x: 0, y, z: 0 }, rotation },
        })),
      })),
    });
    assert.ok(prepared.success);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
    const places = Float64Array.from(frames.flatMap(({ position: p }) => [0, p.y, 0, 0, 0, 0, 1]));
    const selected = nearestPairs(prepared.value, pairs)(frames);
    const full = read(places);
    const kept = read(places, undefined, selected);
    assert.ok(full.success && kept.success);
    const least: number = Math.min(...full.value.map(({ distance }) => distance));
    const expected = full.value.flatMap(({ distance }, i) => distance === least ? [i] : []);
    const actual = kept.value.flatMap(({ distance }, i) => distance === least ? [selected?.[i] ?? i] : []);
    work.push({ scale: h, expected, actual });
    assert.equal(least / h, 31 / 32);
    assert.deepEqual(kept.value, selected?.map((i) => full.value[i]!) ?? full.value);
  }
  for (const { expected, actual } of work) assert.deepEqual(actual, expected);
});

test("ordered windows retain signed ties across a reversed cut and a large world offset", (): void => {
  const n = 31;
  const work: { local: number; sign: number; reverse: boolean; bounds: number; exact: number; least: number }[] = [];
  const offset = 18_014_398_509_481_984;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const skew = { x: 0, y: 0, z: 0.6, w: 0.8 };
  const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
  for (let a = 0; a < n; ++a)
    for (let b = n; b < 2 * n; ++b) pairs.push({ type: "apart", a, b, gap: 0 });
  for (const local of [0, offset]) {
    const links = Array.from({ length: 2 * n }, (_, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `orb-${i}`, material: "steel", kind: "sphere",
        radius: i % n === 1 ? (i < n ? 1.5 : 1) : 0.1,
        transform: { position: { x: i % n === 1 ? local : 0, y: 0, z: 0 }, rotation: identity },
      }],
    }));
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(bodies.success);
    let bounds: number = 0;
    const choose = nearestPairs(bodies.value, pairs.map(({ a, b, ...rest }) => ({
      ...rest, a, get b(): number { ++bounds; return b; },
    })));
    const read = AutoMoviePhysicsClearance.prepare({ bodies: bodies.value, pairs });
    for (const [sign, reverse] of [[1, false], [1, true], [-1, false], [1, false]] as const) {
      const frames = links.map((_, i) => {
        const j: number = i % n;
        const y: number = sign * 16384 * (reverse && i >= n ? n - 1 - j : j);
        const x: number = j === 1 ? offset + (i < n ? 0 : 4) : i < n ? 0 : 1;
        const turn: boolean = j === 1 && local !== 0;
        return {
          position: turn ? { x: x - offset - 0.28 * local, y: y - 0.96 * local, z: 0 } : { x, y, z: 0 },
          rotation: turn ? skew : identity,
        };
      });
      const places = Float64Array.from(frames.flatMap(({ position: p, rotation: q }) =>
        [p.x, p.y, p.z, q.x, q.y, q.z, q.w]));
      bounds = 0;
      const selected = choose(frames);
      const full = read(places);
      const kept = read(places, undefined, selected);
      assert.ok(full.success && kept.success);
      const least: number = Math.min(...full.value.map(({ distance }) => distance));
      assert.deepEqual(kept.value.filter(({ distance }) => distance === least),
        full.value.filter(({ distance }) => distance === least));
      assert.deepEqual(kept.value, selected?.map((i) => full.value[i]!) ?? full.value);
      assert.ok(selected?.every((i, j) => j === 0 || i > selected[j - 1]!));
      work.push({ local, sign, reverse, bounds, exact: kept.value.length, least });
    }
  }
  // The first row and column validate every link. Even with the
  // cancelled translation the remaining reach is below one row.
  for (const { bounds } of work) assert.ok(bounds <= 3 * n, JSON.stringify(work));
});

test("a distant wide body does not fill the search window of narrow neighbours", (): void => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const work: { n: number; reverse: boolean; bounds: number; exact: number; ties: number }[] = [];
  for (const n of [31, 63]) {
    const step: number = 64;
    const links = Array.from({ length: 2 * n }, (_, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `solid-${i}`, material: "steel", kind: "sphere",
        radius: i === 2 * n - 1 ? n * step : 0.125,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation },
      }],
    }));
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(bodies.success);
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
    for (let a = 0; a < n; ++a)
      for (let b = n; b < 2 * n; ++b) pairs.push({ type: "apart", a, b, gap: 0 });
    let bounds: number = 0;
    const choose = nearestPairs(bodies.value, pairs.map(({ a, b, ...rest }) => ({
      ...rest, a, get b(): number { ++bounds; return b; },
    })));
    const read = AutoMoviePhysicsClearance.prepare({ bodies: bodies.value, pairs });
    for (const reverse of [false, true, false]) {
      const frames = links.map((_, i) => ({
        position: {
          x: i === 2 * n - 1 ? 1.5 * n * step : i < n ? 0 : 1,
          y: step * (reverse && i >= n ? 2 * n - 1 - i : i % n), z: 0,
        },
        rotation,
      }));
      const places = Float64Array.from(frames.flatMap(({ position: p }) => [p.x, p.y, 0, 0, 0, 0, 1]));
      bounds = 0;
      const selected = choose(frames);
      const full = read(places);
      const kept = read(places, undefined, selected);
      assert.ok(full.success && kept.success);
      const tied = full.value.filter(({ distance }) => distance === 0.75);
      assert.equal(tied.length, n - 1);
      assert.ok(full.value.every(({ distance }) => distance >= 0.75));
      assert.deepEqual(kept.value.filter(({ distance }) => distance === 0.75), tied);
      assert.deepEqual(kept.value, selected?.map((i) => full.value[i]!) ?? full.value);
      work.push({ n, reverse, bounds, exact: kept.value.length, ties: tied.length });
    }
  }
  // The first row and column must be read. One column is wide but
  // separated in X. For the others only the same Y can be closest.
  for (const { n, bounds, exact } of work)
    assert.ok(bounds <= 4 * n && exact <= 3 * n, JSON.stringify(work));
});

test("dense rows with opposite extremes keep all witnesses at the common boundary", (): void => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  for (const n of [6, 31, 63]) {
    const links = Array.from({ length: 2 * n }, (_, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `ball-${i}`, material: "steel", kind: "sphere", radius: 0.125,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation },
      }],
    }));
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(bodies.success);
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
    for (let a = 0; a < n; ++a)
      for (let b = n; b < 2 * n; ++b) pairs.push({ type: "apart", a, b, gap: 0 });
    let bounds: number = 0;
    const choose = nearestPairs(bodies.value, pairs.map(({ a, b, ...rest }) => ({
      ...rest, a, get b(): number { ++bounds; return b; },
    })));
    const read = AutoMoviePhysicsClearance.prepare({ bodies: bodies.value, pairs });
    const frames = links.map((_, i) => ({
      position: { x: i < n ? 0 : 1, y: i < n ? 0 : 2 * (i - n) / (n - 1) - 1, z: 0 },
      rotation,
    }));
    const places = Float64Array.from(frames.flatMap(({ position: p }) => [p.x, p.y, 0, 0, 0, 0, 1]));
    bounds = 0;
    const selected = choose(frames);
    const full = read(places);
    const kept = read(places, undefined, selected);
    assert.ok(full.success && kept.success);
    assert.deepEqual(kept.value, full.value);
    assert.ok(bounds <= pairs.length);
  }
});

test("world witness rounding preserves a nearest pair beyond the local upper bound", (): void => {
  const offset = 18_014_398_509_481_984;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const skew = { x: 0, y: 0, z: 0.6, w: 0.8 };
  // The skew rotates the local X axis onto (0.28, 0.96, 0). Its translation cancels the rotation.
  for (const local of [0, offset]) {
    const links = [0.1, 1.5, 0.1, 1].map((radius, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `sphere-${i}`, material: "steel", kind: "sphere", radius,
        transform: { position: { x: i % 2 === 1 ? local : 0, y: 0, z: 0 }, rotation: identity },
      }],
    }));
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(bodies.success);
    const pairs = [0, 1].flatMap((a) => [2, 3].map((b) => ({
      type: "apart" as const, a, b, gap: 0,
    })));
    // At this binade the spacing of world positions is four metres.
    const frames = [0, offset, 1, offset + 4].map((x, i) => ({
      position: i % 2 === 1 && local !== 0
        ? { x: x - offset - 0.28 * local, y: -0.96 * local, z: 0 }
        : { x, y: 0, z: 0 },
      rotation: i % 2 === 1 && local !== 0 ? skew : identity,
    }));
    const choose = nearestPairs(bodies.value, pairs);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: bodies.value, pairs });
    const places = Float64Array.from(frames.flatMap(({ position: p, rotation: q }) => [p.x, p.y, p.z, q.x, q.y, q.z, q.w]));
    const full = read(places);
    const selected = read(places, undefined, choose(frames));
    assert.ok(full.success && selected.success);
    const least = Math.min(...full.value.map(({ distance }) => distance));
    assert.deepEqual(
      selected.value.filter(({ distance }) => distance === least),
      full.value.filter(({ distance }) => distance === least),
    );
  }
});
